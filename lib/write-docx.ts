import type { JSONContent } from "@tiptap/react";
import type { Paragraph, Table } from "docx";

type Docx = typeof import("docx");

const toHex = (c: unknown): string | undefined =>
  typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c.slice(1).toUpperCase() : undefined;

const toFont = (v: unknown): string | undefined => {
  if (typeof v !== "string") return undefined;
  const f = v.split(",")[0].replace(/["']/g, "").trim();
  return f || undefined;
};

const toHalfPoints = (v: unknown): number | undefined => {
  if (typeof v !== "string") return undefined;
  const m = /^([\d.]+)\s*(pt|px)?$/i.exec(v.trim());
  if (!m) return undefined;
  const n = parseFloat(m[1]);
  const pt = (m[2] ?? "pt").toLowerCase() === "px" ? n * 0.75 : n;
  return Math.max(2, Math.round(pt * 2));
};

export type DocxPage = {
  widthMm: number; heightMm: number; landscape: boolean; marginVMm: number; marginHMm: number;
  header?: string; footer?: string; pageNumbers?: boolean;
};

export async function buildDocxBlob(title: string, doc: JSONContent, page?: DocxPage): Promise<Blob> {
  const d: Docx = await import("docx");
  const {
    Document, Packer, Paragraph: P, TextRun, HeadingLevel, AlignmentType, Table: T, TableRow,
    TableCell, WidthType, ShadingType, LevelFormat, BorderStyle, PageOrientation,
    ExternalHyperlink, PageBreak, LineRuleType, Header, Footer, PageNumber, ImageRun,
  } = d;

  const headingLevels = [
    HeadingLevel.HEADING_1, HeadingLevel.HEADING_2, HeadingLevel.HEADING_3,
    HeadingLevel.HEADING_4, HeadingLevel.HEADING_5, HeadingLevel.HEADING_6,
  ];

  const align = (a: unknown) =>
    a === "center" ? AlignmentType.CENTER
    : a === "right" ? AlignmentType.RIGHT
    : a === "justify" ? AlignmentType.JUSTIFIED
    : AlignmentType.LEFT;

  const inline = (nodes: JSONContent[] | undefined, font?: string) => {
    const out: (InstanceType<typeof TextRun> | InstanceType<typeof ExternalHyperlink>)[] = [];
    for (const n of nodes ?? []) {
      if (n.type === "hardBreak") { out.push(new TextRun({ break: 1 })); continue; }
      if (n.type !== "text" || !n.text) continue;
      const marks = n.marks ?? [];
      const has = (t: string) => marks.some((m) => m.type === t);
      const ts = (marks.find((m) => m.type === "textStyle")?.attrs ?? {}) as Record<string, unknown>;
      const link = marks.find((m) => m.type === "link");
      const href = typeof link?.attrs?.href === "string" ? (link.attrs.href as string) : undefined;
      const color = toHex(ts.color);
      const fontName = toFont(ts.fontFamily);
      const sizeHp = toHalfPoints(ts.fontSize);
      const hl = marks.find((m) => m.type === "highlight");
      const fill = hl ? (toHex(hl.attrs?.color) ?? "FFF3A3") : undefined;
      const run = new TextRun({
        text: n.text,
        bold: has("bold"),
        italics: has("italic"),
        underline: has("underline") || href ? {} : undefined,
        strike: has("strike"),
        color: color ?? (href ? "1D4ED8" : undefined),
        font: font ?? fontName,
        size: sizeHp,
        subScript: has("subscript"),
        superScript: has("superscript"),
        shading: fill ? { type: ShadingType.CLEAR, fill, color: "auto" } : undefined,
      });
      out.push(href ? new ExternalHyperlink({ link: href, children: [run] }) : run);
    }
    return out;
  };

  const lineSpacing = (nodes: JSONContent[] | undefined) => {
    for (const n of nodes ?? []) {
      const ts = n.marks?.find((m) => m.type === "textStyle")?.attrs;
      const v = parseFloat(String(ts?.lineHeight ?? ""));
      if (v > 0) return { line: Math.round(v * 240), lineRule: LineRuleType.AUTO };
    }
    return {};
  };

  let olInstance = 0;

  const listBlocks = (list: JSONContent, level: number, instance: number): Paragraph[] => {
    const ordered = list.type === "orderedList";
    const lv = Math.min(level, 3);
    const out: Paragraph[] = [];
    for (const item of list.content ?? []) {
      for (const child of item.content ?? []) {
        if (child.type === "bulletList" || child.type === "orderedList") {
          out.push(...listBlocks(child, level + 1, child.type === "orderedList" ? ++olInstance : 0));
        } else {
          out.push(new P({
            children: inline(child.content),
            alignment: align(child.attrs?.textAlign),
            ...(ordered
              ? { numbering: { reference: "ol", level: lv, instance } }
              : { bullet: { level: lv } }),
          }));
        }
      }
    }
    return out;
  };

  const taskBlocks = (list: JSONContent, level: number): Paragraph[] => {
    const out: Paragraph[] = [];
    for (const item of list.content ?? []) {
      let first = true;
      for (const child of item.content ?? []) {
        if (child.type === "taskList") {
          out.push(...taskBlocks(child, level + 1));
        } else if (child.type === "bulletList" || child.type === "orderedList") {
          out.push(...listBlocks(child, level + 1, child.type === "orderedList" ? ++olInstance : 0));
        } else {
          const box = new TextRun({ text: item.attrs?.checked ? "\u2611 " : "\u2610 ", font: "Segoe UI Symbol" });
          out.push(new P({
            children: first ? [box, ...inline(child.content)] : inline(child.content),
            indent: { left: 360 * (Math.min(level, 6) + 1) },
            alignment: align(child.attrs?.textAlign),
            spacing: { after: 60 },
          }));
          first = false;
        }
      }
    }
    return out;
  };

  const block = (n: JSONContent): (Paragraph | Table)[] => {
    switch (n.type) {
      case "paragraph":
        return [new P({ children: inline(n.content), alignment: align(n.attrs?.textAlign), spacing: { after: 120, ...lineSpacing(n.content) } })];
      case "heading": {
        const lv = Math.min(Math.max(Number(n.attrs?.level ?? 1), 1), 6);
        return [new P({
          heading: headingLevels[lv - 1],
          children: inline(n.content),
          alignment: align(n.attrs?.textAlign),
          spacing: { before: 240, after: 120 },
        })];
      }
      case "bulletList":
        return listBlocks(n, 0, 0);
      case "orderedList":
        return listBlocks(n, 0, ++olInstance);
      case "blockquote":
        return (n.content ?? []).flatMap((c) =>
          c.type === "paragraph"
            ? [new P({
                children: inline(c.content),
                indent: { left: 567 },
                border: { left: { style: BorderStyle.SINGLE, size: 18, color: "00872A", space: 8 } },
              })]
            : block(c));
      case "codeBlock":
        return [new P({
          children: inline(n.content, "Courier New"),
          shading: { type: ShadingType.CLEAR, fill: "F3F4F6", color: "auto" },
        })];
      case "horizontalRule":
        return [new P({ border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: "999999", space: 1 } } })];
      case "taskList":
        return taskBlocks(n, 0);
      case "image": {
        const m = /^data:image\/(png|jpeg|jpg|gif|bmp);base64,(.+)$/i.exec(String(n.attrs?.src ?? ""));
        if (!m) return [];
        const bin = atob(m[2]);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        const kind = m[1].toLowerCase() === "jpeg" ? "jpg" : (m[1].toLowerCase() as "png" | "jpg" | "gif" | "bmp");
        let w = Number(n.attrs?.width) || 400;
        let h = Number(n.attrs?.height) || Math.round(w * 0.66);
        const maxPx = page
          ? Math.round((((page.landscape ? page.heightMm : page.widthMm) - 2 * page.marginHMm) / 25.4) * 96)
          : 600;
        if (w > maxPx) {
          h = Math.round((h * maxPx) / w);
          w = maxPx;
        }
        return [new P({
          alignment: n.attrs?.align === "center" ? AlignmentType.CENTER : n.attrs?.align === "right" ? AlignmentType.RIGHT : AlignmentType.LEFT,
          children: [new ImageRun({ type: kind, data: bytes, transformation: { width: w, height: h } })],
          spacing: { after: 120 },
        })];
      }
      case "pageBreak":
        return [new P({ children: [new PageBreak()] })];
      case "table":
        return [table(n)];
      default:
        return [];
    }
  };

  const table = (n: JSONContent): Table =>
    new T({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: (n.content ?? []).map((row) =>
        new TableRow({
          children: (row.content ?? []).map((cell) => {
            const kids = (cell.content ?? []).flatMap((c) => block(c));
            return new TableCell({
              children: kids.length ? kids : [new P("")],
              columnSpan: Number(cell.attrs?.colspan ?? 1) || 1,
              shading: toHex(cell.attrs?.backgroundColor)
                ? { type: ShadingType.CLEAR, fill: toHex(cell.attrs?.backgroundColor) as string, color: "auto" }
                : cell.type === "tableHeader"
                  ? { type: ShadingType.CLEAR, fill: "E6F4EA", color: "auto" }
                  : undefined,
            });
          }),
        })),
    });

  const children = (doc.content ?? []).flatMap((n) => block(n));
  const levels = [0, 1, 2, 3].map((i) => ({
    level: i,
    format: LevelFormat.DECIMAL,
    text: "%" + (i + 1) + ".",
    alignment: AlignmentType.LEFT,
    style: { paragraph: { indent: { left: 720 * (i + 1), hanging: 360 } } },
  }));

  const grey = { size: 18, color: "6B7280" };
  const headerPart = page?.header
    ? {
        default: new Header({
          children: [new P({ alignment: AlignmentType.CENTER, children: [new TextRun({ text: page.header, ...grey })] })],
        }),
      }
    : undefined;
  const footKids: (string | (typeof PageNumber)[keyof typeof PageNumber])[] = [];
  if (page?.footer) footKids.push(page.footer + (page.pageNumbers ? "   \u00B7   " : ""));
  if (page?.pageNumbers) footKids.push("Page ", PageNumber.CURRENT, " of ", PageNumber.TOTAL_PAGES);
  const footerPart = footKids.length
    ? {
        default: new Footer({
          children: [new P({ alignment: AlignmentType.CENTER, children: [new TextRun({ children: footKids, ...grey })] })],
        }),
      }
    : undefined;

  const tw = (mm: number) => Math.round((mm / 25.4) * 1440);
  const file = new Document({
    creator: "ALIMXL Write",
    title,
    styles: { default: { document: { run: { font: { ascii: "Calibri", hAnsi: "Calibri", eastAsia: "Calibri", cs: "Nirmala UI" }, size: 24 } } } },
    numbering: { config: [{ reference: "ol", levels }] },
    sections: [{
      properties: page
        ? {
            page: {
              size: {
                width: tw(page.widthMm),
                height: tw(page.heightMm),
                orientation: page.landscape ? PageOrientation.LANDSCAPE : PageOrientation.PORTRAIT,
              },
              margin: {
                top: tw(page.marginVMm),
                bottom: tw(page.marginVMm),
                left: tw(page.marginHMm),
                right: tw(page.marginHMm),
              },
            },
          }
        : {},
      headers: headerPart,
      footers: footerPart,
      children: children.length ? children : [new P("")],
    }],
  });

  return Packer.toBlob(file);
}
