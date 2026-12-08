import type { JSONContent } from "@tiptap/react";
import type { Paragraph, Table } from "docx";

type Docx = typeof import("docx");

const toHex = (c: unknown): string | undefined =>
  typeof c === "string" && /^#[0-9a-f]{6}$/i.test(c) ? c.slice(1).toUpperCase() : undefined;

export type DocxPage = { widthMm: number; heightMm: number; landscape: boolean; marginVMm: number; marginHMm: number };

export async function buildDocxBlob(title: string, doc: JSONContent, page?: DocxPage): Promise<Blob> {
  const d: Docx = await import("docx");
  const {
    Document, Packer, Paragraph: P, TextRun, HeadingLevel, AlignmentType, Table: T, TableRow,
    TableCell, WidthType, ShadingType, LevelFormat, BorderStyle, PageOrientation,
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
    const out: InstanceType<typeof TextRun>[] = [];
    for (const n of nodes ?? []) {
      if (n.type === "hardBreak") { out.push(new TextRun({ break: 1 })); continue; }
      if (n.type !== "text" || !n.text) continue;
      const marks = n.marks ?? [];
      const has = (t: string) => marks.some((m) => m.type === t);
      const color = toHex(marks.find((m) => m.type === "textStyle")?.attrs?.color);
      const hl = marks.find((m) => m.type === "highlight");
      const fill = hl ? (toHex(hl.attrs?.color) ?? "FFF3A3") : undefined;
      out.push(new TextRun({
        text: n.text,
        bold: has("bold"),
        italics: has("italic"),
        underline: has("underline") ? {} : undefined,
        strike: has("strike"),
        color,
        font,
        shading: fill ? { type: ShadingType.CLEAR, fill, color: "auto" } : undefined,
      }));
    }
    return out;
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

  const block = (n: JSONContent): (Paragraph | Table)[] => {
    switch (n.type) {
      case "paragraph":
        return [new P({ children: inline(n.content), alignment: align(n.attrs?.textAlign), spacing: { after: 120 } })];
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
              shading: cell.type === "tableHeader"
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

  const tw = (mm: number) => Math.round((mm / 25.4) * 1440);
  const file = new Document({
    creator: "ALIMXL Write",
    title,
    styles: { default: { document: { run: { font: "Calibri", size: 24 } } } },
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
      children: children.length ? children : [new P("")],
    }],
  });

  return Packer.toBlob(file);
}
