import "regenerator-runtime/runtime";
// Direct one-click PDF engine. Independent of the print dialog engine.
import type { PDFDocument } from "pdf-lib";
import { createBnFace, type BnFace } from "./bn-shaping";


type RGB = [number, number, number];


export interface DirectPdfStyle {
  bg?: string;
  color?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  fontSize?: number;
  align?: "left" | "center" | "right" | "justify";
  verticalAlign?: "top" | "middle" | "bottom";
  wrap?: boolean;
  borders?: { top?: boolean; right?: boolean; bottom?: boolean; left?: boolean };
  borderColor?: string;
  borderWidth?: number;
}
export interface DirectPdfCell { value: string; style?: DirectPdfStyle }
export interface DirectPdfFontBytes {
  bnRegular: ArrayBuffer; bnBold: ArrayBuffer; latinRegular: ArrayBuffer; latinBold: ArrayBuffer;
}
export interface DirectPdfInput {
  workbookName: string;
  sheetName: string;
  rows: number[];
  cols: number[];
  repeatRows?: number[];
  getCell: (row: number, col: number) => DirectPdfCell | undefined;
  colWidth: (col: number) => number;
  rowHeight: (row: number) => number;
  paper: string;
  orientation: string;
  showGridlines: boolean;
  fonts: DirectPdfFontBytes;
  onProgress?: (fraction: number) => void;
}


const PX = 0.75;
const MM = 72 / 25.4;
const MAX_PAGES = 30000;
const PAPER: Record<string, [number, number]> = { A4: [595.28, 841.89], Letter: [612, 792], Legal: [612, 1008] };
const GREEN: RGB = [1 / 255, 78 / 255, 0];
const GOLD: RGB = [227 / 255, 162 / 255, 0];
const INK: RGB = [0.06, 0.09, 0.16];
const MUTED: RGB = [0.4, 0.45, 0.5];
const NAMED: Record<string, RGB> = {
  white: [1, 1, 1], black: [0, 0, 0], red: [1, 0, 0], green: [0, 0.5, 0], blue: [0, 0, 1],
  yellow: [1, 1, 0], orange: [1, 0.65, 0], gray: [0.5, 0.5, 0.5], grey: [0.5, 0.5, 0.5],
  purple: [0.5, 0, 0.5], silver: [0.75, 0.75, 0.75], navy: [0, 0, 0.5], teal: [0, 0.5, 0.5],
};


let fontPromise: Promise<DirectPdfFontBytes> | null = null;
let running = false;


export function loadDirectPdfFonts(): Promise<DirectPdfFontBytes> {
  if (!fontPromise) {
    const get = async (name: string) => {
      const response = await fetch("/fonts/" + name);
      if (!response.ok) throw new Error("Font load failed: " + name);
      return response.arrayBuffer();
    };
    fontPromise = Promise.all([get("noto-bn-400.ttf"), get("noto-bn-700.ttf"), get("noto-lat-400.ttf"), get("noto-lat-700.ttf")])
      .then(([bnRegular, bnBold, latinRegular, latinBold]) => ({ bnRegular, bnBold, latinRegular, latinBold }))
      .catch((error) => { fontPromise = null; throw error; });
  }
  return fontPromise;
}


const num = (v: number) => { const r = Math.round(v * 100) / 100; return Object.is(r, -0) ? "0" : String(r); };
const c3 = (v: number) => String(Math.round(v * 1000) / 1000);
const col3 = (c: RGB) => c3(c[0]) + " " + c3(c[1]) + " " + c3(c[2]);
const safe = (v: number | undefined, fallback: number) => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : fallback);
const hex4 = (n: number) => n.toString(16).padStart(4, "0");
const utf16Hex = (s: string) => {
  let h = "FEFF";
  for (let i = 0; i < s.length; i += 1) h += hex4(s.charCodeAt(i));
  return h;
};


type SegmenterCtor = new (locale?: string, options?: { granularity: string }) => { segment(input: string): Iterable<{ segment: string }> };
let segmenter: { segment(input: string): Iterable<{ segment: string }> } | null | undefined;
function graphemes(text: string): string[] {
  if (segmenter === undefined) {
    const Ctor = (Intl as unknown as { Segmenter?: SegmenterCtor }).Segmenter;
    segmenter = Ctor ? new Ctor(undefined, { granularity: "grapheme" }) : null;
  }
  if (!segmenter) return Array.from(text);
  return Array.from(segmenter.segment(text), (part) => part.segment);
}


function parseColor(input?: string): RGB | null {
  if (!input) return null;
  const s = input.trim().toLowerCase();
  if (!s || s === "transparent" || s === "none") return null;
  let m = /^#([0-9a-f]{3})$/.exec(s);
  if (m) { const h = m[1]; return [parseInt(h[0] + h[0], 16) / 255, parseInt(h[1] + h[1], 16) / 255, parseInt(h[2] + h[2], 16) / 255]; }
  m = /^#([0-9a-f]{6})([0-9a-f]{2})?$/.exec(s);
  if (m) {
    if (m[2] && parseInt(m[2], 16) === 0) return null;
    const h = m[1];
    return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255];
  }
  m = /^rgba?\(\s*(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)[\s,]+(\d+(?:\.\d+)?)(?:[\s,/]+(\d*\.?\d+))?\s*\)$/.exec(s);
  if (m) {
    if (m[4] !== undefined && Number(m[4]) === 0) return null;
    return [Math.min(255, Number(m[1])) / 255, Math.min(255, Number(m[2])) / 255, Math.min(255, Number(m[3])) / 255];
  }
  return NAMED[s] ?? null;
}


function splitRuns(text: string): Array<{ text: string; bn: boolean }> {
  const runs: Array<{ text: string; bn: boolean }> = [];
  let cur = "";
  let curBn = false;
  let started = false;
  for (const ch of text) {
    const cp = ch.codePointAt(0) ?? 0;
    const isBn = (cp >= 0x0980 && cp <= 0x09ff) || cp === 0x200c || cp === 0x200d || cp === 0x0964 || cp === 0x0965;
    const bn: boolean = cp === 0x20 || cp === 0xa0 ? curBn : isBn;
    if (!started) { curBn = bn; started = true; }
    if (bn !== curBn) { runs.push({ text: cur, bn: curBn }); cur = ""; curBn = bn; }
    cur += ch;
  }
  if (cur) runs.push({ text: cur, bn: curBn });
  return runs;
}


export async function buildDirectPdf(input: DirectPdfInput): Promise<Uint8Array> {
  if (running) throw new Error("PDF export is already running.");
  running = true;
  try { return await build(input); } finally { running = false; }
}


async function build(input: DirectPdfInput): Promise<Uint8Array> {
  const pdfLib = await import("pdf-lib");
  const pdfDoc: PDFDocument = await pdfLib.PDFDocument.create();
  const [bnR, bnB, ltR, ltB] = await Promise.all([
    createBnFace(pdfLib, pdfDoc, input.fonts.bnRegular, "NotoSansBengali-Regular"),
    createBnFace(pdfLib, pdfDoc, input.fonts.bnBold, "NotoSansBengali-Bold"),
    createBnFace(pdfLib, pdfDoc, input.fonts.latinRegular, "NotoSans-Regular"),
    createBnFace(pdfLib, pdfDoc, input.fonts.latinBold, "NotoSans-Bold"),
  ]);
  const fontTags: Array<[BnFace, string]> = [[bnR, "FA"], [bnB, "FB"], [ltR, "FC"], [ltB, "FD"]];
  const pick = (bn: boolean, bold: boolean) => (bn ? (bold ? bnB : bnR) : bold ? ltB : ltR);


  const measure = (text: string, size: number, bold: boolean) => {
    let w = 0;
    for (const run of splitRuns(text)) w += pick(run.bn, bold).shape(run.text).width * size;
    return w;
  };
  const fit = (text: string, size: number, bold: boolean, maxW: number) => {
    if (measure(text, size, bold) <= maxW) return text;
    const g = graphemes(text);
    let lo = 1;
    let hi = g.length;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      if (measure(g.slice(0, mid).join("") + "\u2026", size, bold) <= maxW) lo = mid;
      else hi = mid - 1;
    }
    return g.slice(0, lo).join("") + "\u2026";
  };
  const wrap = (text: string, maxW: number, size: number, bold: boolean): string[] => {
    const out: string[] = [];
    for (const para of text.split("\n")) {
      if (para === "") { out.push(""); continue; }
      let line = "";
      for (const word of para.split(" ")) {
        const cand = line === "" ? word : line + " " + word;
        if (measure(cand, size, bold) <= maxW) { line = cand; continue; }
        if (line !== "") { out.push(line); line = ""; }
        if (measure(word, size, bold) <= maxW) { line = word; continue; }
        let chunk = "";
        for (const ch of graphemes(word)) {
          if (chunk !== "" && measure(chunk + ch, size, bold) > maxW) { out.push(chunk); chunk = ""; }
          chunk += ch;
        }
        line = chunk;
      }
      out.push(line);
    }
    return out;
  };


  const base = PAPER[input.paper] ?? PAPER.A4;
  const landscape = input.orientation === "landscape";
  const pageW = landscape ? base[1] : base[0];
  const pageH = landscape ? base[0] : base[1];
  const mx = 10 * MM;
  const top = 22 * MM;
  const bottom = 14 * MM;
  const availW = pageW - 2 * mx;
  const availH = pageH - top - bottom;
  const MIN_SCALE = 0.6;
  const { rows, cols } = input;
  const repeat = input.repeatRows ?? [];


  const maxColPx = availW / (PX * MIN_SCALE);
  const colPx = cols.map((c) => Math.min(safe(input.colWidth(c), 120), maxColPx));
  const totalPt = colPx.reduce((s, v) => s + v * PX, 0);
  let scale = Math.min(1, availW / totalPt);
  const groups: Array<{ from: number; to: number }> = [];
  if (scale >= MIN_SCALE) {
    groups.push({ from: 0, to: cols.length });
  } else {
    scale = MIN_SCALE;
    let start = 0;
    let acc = 0;
    for (let i = 0; i < cols.length; i += 1) {
      const w = colPx[i] * PX * scale;
      if (i > start && acc + w > availW) { groups.push({ from: start, to: i }); start = i; acc = 0; }
      acc += w;
    }
    groups.push({ from: start, to: cols.length });
  }
  const colPt = colPx.map((v) => v * PX * scale);
  const rowH = (r: number) => safe(input.rowHeight(r), 36) * PX * scale;
  const repH = repeat.reduce((s, r) => s + rowH(r), 0);


  const rowPages: Array<[number, number]> = [];
  let start = 0;
  let used = 0;
  for (let i = 0; i < rows.length; i += 1) {
    const h = rowH(rows[i]);
    const limit = availH - (rowPages.length > 0 ? repH : 0);
    if (i > start && used + h > limit) { rowPages.push([start, i]); start = i; used = 0; }
    used += h;
  }
  rowPages.push([start, rows.length]);
  const totalPages = rowPages.length * groups.length;
  if (totalPages > MAX_PAGES) throw new Error("Too many pages (" + totalPages + "). Hide rows or reduce the range.");


  const title = input.workbookName || "ALIMXL Workbook";
  const stamp = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date());


  const textOps = (keys: Map<BnFace, string>, text: string, x: number, y: number, size: number, bold: boolean, italic: boolean, color: RGB) => {
    const skew = italic ? "0.21" : "0";
    const k = size / 1000;
    let out = "/Span <</ActualText <" + utf16Hex(text) + ">>> BDC BT " + col3(color) + " rg ";
    let pen = x;
    for (const run of splitRuns(text)) {
      const face = pick(run.bn, bold);
      const shaped = face.shape(run.text);
      out += keys.get(face) + " " + num(size) + " Tf ";
      let arr = "";
      let cur = "";
      let segX = pen;
      const flush = () => {
        if (cur) { arr += "<" + cur + ">"; cur = ""; }
        if (arr) { out += "1 0 " + skew + " 1 " + num(segX) + " " + num(y) + " Tm [" + arr + "] TJ "; arr = ""; }
      };
      for (let i = 0; i < shaped.gids.length; i += 1) {
        const gid = shaped.gids[i];
        const adv = shaped.adv[i];
        const dx = shaped.xo[i];
        const dy = shaped.yo[i];
        if (dx !== 0 || dy !== 0) {
          flush();
          out += "1 0 " + skew + " 1 " + num(pen + dx * k) + " " + num(y + dy * k) + " Tm [<" + hex4(gid) + ">] TJ ";
          pen += adv * k;
          segX = pen;
          continue;
        }
        if (cur === "" && arr === "") segX = pen;
        cur += hex4(gid);
        const corr = Math.round((face.declared(gid) - adv) * 100) / 100;
        if (corr !== 0) { arr += "<" + cur + ">" + num(corr); cur = ""; }
        pen += adv * k;
      }
      flush();
    }
    return out + "ET EMC\n";
  };


  const cellOps = (keys: Map<BnFace, string>, cell: DirectPdfCell, x: number, yb: number, w: number, h: number) => {
    const style = cell.style ?? {};
    const size = Math.max(4, (style.fontSize && style.fontSize > 0 ? style.fontSize : 14) * PX * scale);
    const bold = !!style.bold;
    const italic = !!style.italic;
    const color = parseColor(style.color) ?? INK;
    const pad = Math.max(1.5, 4 * PX * scale);
    const inner = w - 2 * pad;
    if (inner <= 1) return "";
    let raw = cell.value.replace(/\r/g, "").replace(/\t/g, " ");
    if (raw.length > 2000) raw = raw.slice(0, 2000);
    const lines = style.wrap ? wrap(raw, inner, size, bold) : [raw.replace(/\n/g, " ")];
    const lineH = size * 1.3;
    const blockH = lines.length * lineH;
    const va = style.verticalAlign ?? "middle";
    const topY = va === "top" ? yb + h - pad : va === "bottom" ? yb + pad + blockH : yb + h / 2 + blockH / 2;
    const align = style.align ?? "left";
    let overflow = blockH > h;
    let body = "";
    lines.forEach((line, i) => {
      if (line === "") return;
      const lw = measure(line, size, bold);
      if (lw > inner) overflow = true;
      let tx = x + pad;
      if (lw <= inner) {
        if (align === "center") tx = x + (w - lw) / 2;
        else if (align === "right") tx = x + w - pad - lw;
      }
      const baseline = topY - i * lineH - (lineH - size) / 2 - size * 0.82;
      body += textOps(keys, line, tx, baseline, size, bold, italic, color);
      if (style.underline) body += col3(color) + " rg " + num(tx) + " " + num(baseline - size * 0.14) + " " + num(Math.min(lw, inner)) + " " + num(Math.max(0.4, size * 0.06)) + " re f\n";
    });
    if (!body) return "";
    return overflow ? "q " + num(x) + " " + num(yb) + " " + num(w) + " " + num(h) + " re W n\n" + body + "Q\n" : body;
  };


  let pageNo = 0;
  for (const group of groups) {
    for (let rp = 0; rp < rowPages.length; rp += 1) {
      pageNo += 1;
      const page = pdfDoc.addPage([pageW, pageH]);
      const keys = new Map<BnFace, string>();
      for (const [font, tag] of fontTags) keys.set(font, page.node.newFontDictionary(tag, font.ref).toString());
      const fills: string[] = [];
      const grid: string[] = [];
      const lines: string[] = [];
      const texts: string[] = [];


      const bandH = 12 * MM;
      fills.push(col3(GREEN) + " rg 0 " + num(pageH - bandH) + " " + num(pageW) + " " + num(bandH) + " re f\n");
      fills.push(col3(GOLD) + " rg 0 " + num(pageH - bandH - 1.4) + " " + num(pageW) + " 1.4 re f\n");
      const titleText = fit(title, 12, true, availW * 0.62);
      texts.push(textOps(keys, titleText, mx, pageH - bandH / 2 - 4, 12, true, false, [1, 1, 1]));
      const rightText = fit(input.sheetName + "  \u2022  " + stamp, 8, false, availW * 0.36);
      texts.push(textOps(keys, rightText, pageW - mx - measure(rightText, 8, false), pageH - bandH / 2 - 3, 8, false, false, [0.97, 0.85, 0.5]));


      const fy = bottom / 2 - 2;
      lines.push(col3(GOLD) + " RG 0.6 w " + num(mx) + " " + num(bottom - 4) + " m " + num(pageW - mx) + " " + num(bottom - 4) + " l S\n");
      texts.push(textOps(keys, "ALIMXL", mx, fy, 8, true, false, GREEN));
      const mid = fit(input.sheetName, 8, false, availW * 0.4);
      texts.push(textOps(keys, mid, (pageW - measure(mid, 8, false)) / 2, fy, 8, false, false, MUTED));
      const pageLabel = "Page " + pageNo + " of " + totalPages;
      texts.push(textOps(keys, pageLabel, pageW - mx - measure(pageLabel, 8, false), fy, 8, false, false, MUTED));


      const [from, to] = rowPages[rp];
      const tableRows = (rp > 0 ? repeat : []).concat(rows.slice(from, to));
      let y = pageH - top;
      for (const r of tableRows) {
        const h = rowH(r);
        const yb = y - h;
        let x = mx;
        for (let ci = group.from; ci < group.to; ci += 1) {
          const w = colPt[ci];
          const cell = input.getCell(r, cols[ci]);
          const style = cell?.style;
          const bg = parseColor(style?.bg);
          if (bg) fills.push(col3(bg) + " rg " + num(x) + " " + num(yb) + " " + num(w) + " " + num(h) + " re f\n");
          if (input.showGridlines) grid.push(num(x) + " " + num(yb) + " " + num(w) + " " + num(h) + " re ");
          if (style?.borders) {
            const bc = parseColor(style.borderColor) ?? [0, 0, 0];
            const bw = Math.min(3, Math.max(0.4, safe(style.borderWidth, 1) * PX * scale));
            const head = col3(bc) + " RG " + num(bw) + " w ";
            const b = style.borders;
            if (b.top) lines.push(head + num(x) + " " + num(y) + " m " + num(x + w) + " " + num(y) + " l S\n");
            if (b.bottom) lines.push(head + num(x) + " " + num(yb) + " m " + num(x + w) + " " + num(yb) + " l S\n");
            if (b.left) lines.push(head + num(x) + " " + num(yb) + " m " + num(x) + " " + num(y) + " l S\n");
            if (b.right) lines.push(head + num(x + w) + " " + num(yb) + " m " + num(x + w) + " " + num(y) + " l S\n");
          }
          if (cell && cell.value !== "") {
            const ops = cellOps(keys, cell, x, yb, w, h);
            if (ops) texts.push(ops);
          }
          x += w;
        }
        y = yb;
      }


      const content = fills.join("") + (grid.length ? "0.45 w 0.82 0.84 0.86 RG " + grid.join("") + "S\n" : "") + lines.join("") + texts.join("");
      page.node.addContentStream(pdfDoc.context.register(pdfDoc.context.flateStream(content)));


      if (pageNo % 8 === 0) {
        input.onProgress?.((pageNo / totalPages) * 0.92);
        await new Promise<void>((resolve) => setTimeout(resolve, 0));
      }
    }
  }


  for (const [font] of fontTags) font.finish();
  pdfDoc.setTitle(title);
  pdfDoc.setProducer("ALIMXL");
  pdfDoc.setCreator("ALIMXL");
  pdfDoc.setCreationDate(new Date());
  const bytes = await pdfDoc.save({ objectsPerTick: 100 });
  input.onProgress?.(1);
  return bytes;
}
