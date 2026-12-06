// HarfBuzz shaping + Type0/Identity-H font embedding for the direct PDF engine.
import type { PDFDocument, PDFRef } from "pdf-lib";
import type * as HB from "harfbuzzjs";

export interface Shaped {
  gids: number[];
  adv: number[];
  xo: number[];
  yo: number[];
  width: number;
}

export interface BnFace {
  ref: PDFRef;
  shape(text: string): Shaped;
  declared(gid: number): number;
  finish(): void;
}

type PdfLibModule = typeof import("pdf-lib");

let hbPromise: Promise<typeof HB> | null = null;

export function loadHarfBuzz(): Promise<typeof HB> {
  if (!hbPromise) {
    const url = "/hb/index.mjs";
    hbPromise = (import(/* webpackIgnore: true */ /* turbopackIgnore: true */ url) as Promise<typeof HB>).catch((error) => {
      hbPromise = null;
      throw error;
    });
  }
  return hbPromise;
}

export async function createBnFace(
  pdfLib: PdfLibModule,
  pdfDoc: PDFDocument,
  bytes: ArrayBuffer,
  baseName: string,
): Promise<BnFace> {
  const hb = await loadHarfBuzz();
  const blob = new hb.Blob(bytes);
  const face = new hb.Face(blob, 0);
  const font = new hb.Font(face);
  const k = 1000 / face.upem;
  const buffer = new hb.Buffer();
  const cache = new Map<string, Shaped>();
  const widths = new Map<number, number>();

  const ctx = pdfDoc.context;
  const { PDFName, PDFString } = pdfLib;

  const fileRef = ctx.register(ctx.flateStream(new Uint8Array(bytes), { Length1: bytes.byteLength }));
  const descRef = ctx.register(
    ctx.obj({
      Type: "FontDescriptor",
      FontName: baseName,
      Flags: 4,
      FontBBox: [-500, -600, 1500, 1200],
      ItalicAngle: 0,
      Ascent: 1000,
      Descent: -300,
      CapHeight: 700,
      StemV: 80,
      FontFile2: fileRef,
    }),
  );
  const cidDict = ctx.obj({
    Type: "Font",
    Subtype: "CIDFontType2",
    BaseFont: baseName,
    CIDSystemInfo: { Registry: PDFString.of("Adobe"), Ordering: PDFString.of("Identity"), Supplement: 0 },
    FontDescriptor: descRef,
    CIDToGIDMap: "Identity",
  });
  const cidRef = ctx.register(cidDict);
  const ref = ctx.register(
    ctx.obj({
      Type: "Font",
      Subtype: "Type0",
      BaseFont: baseName,
      Encoding: "Identity-H",
      DescendantFonts: [cidRef],
    }),
  );

  const shape = (text: string): Shaped => {
    const hit = cache.get(text);
    if (hit) return hit;
    buffer.clearContents();
    buffer.addText(text);
    buffer.guessSegmentProperties();
    hb.shape(font, buffer);
    const out = buffer.getGlyphInfosAndPositions();
    const gids: number[] = [];
    const adv: number[] = [];
    const xo: number[] = [];
    const yo: number[] = [];
    let total = 0;
    for (const g of out) {
      const a = (g.xAdvance ?? 0) * k;
      gids.push(g.codepoint);
      adv.push(a);
      xo.push((g.xOffset ?? 0) * k);
      yo.push((g.yOffset ?? 0) * k);
      total += a;
      if (!widths.has(g.codepoint)) widths.set(g.codepoint, Math.round(a));
    }
    const shaped: Shaped = { gids, adv, xo, yo, width: total / 1000 };
    if (cache.size > 200000) cache.clear();
    cache.set(text, shaped);
    return shaped;
  };

  const finish = () => {
    const w: Array<number | number[]> = [];
    const entries = Array.from(widths.entries()).sort((a, b) => a[0] - b[0]);
    for (const [gid, width] of entries) w.push(gid, [width]);
    cidDict.set(PDFName.of("W"), ctx.obj(w));
  };

  return { ref, shape, declared: (gid) => widths.get(gid) ?? 0, finish };
}
