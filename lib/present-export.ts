import { getTheme } from "./present-model.mjs";
import type { Deck } from "./present-model.mjs";
import { planSlide, safeFileName } from "./present-export-plan.mjs";

function download(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export async function exportPptx(deck: Deck): Promise<void> {
  const { default: PptxGenJS } = await import("pptxgenjs");
  const pres = new PptxGenJS();
  pres.layout = "LAYOUT_16x9";
  pres.title = deck.name;
  pres.author = "ALIMXL Present";
  pres.company = "ALIMXL";
  const theme = getTheme(deck.themeId);

  for (const source of deck.slides) {
    const plan = planSlide(source, theme);
    const slide = pres.addSlide();
    slide.background = { color: plan.background };
    for (const el of plan.elements) {
      if (el.kind === "rect") {
        slide.addShape(pres.ShapeType.rect, {
          x: el.x,
          y: el.y,
          w: el.w,
          h: el.h,
          fill: { color: el.color },
          line: { type: "none" },
        });
      } else if (el.kind === "shape") {
        const type = el.shape === "ellipse" ? pres.ShapeType.ellipse : el.shape === "arrow" ? pres.ShapeType.rightArrow : pres.ShapeType.rect;
        slide.addShape(type, { x: el.x, y: el.y, w: el.w, h: el.h, fill: { color: el.fill }, line: { type: "none" } });
      } else if (el.kind === "image") {
        slide.addImage({ data: el.data, x: el.x, y: el.y, w: el.w, h: el.h, altText: el.alt });
      } else {
        const runs = el.lines.map((text, i) => ({
          text,
          options: { breakLine: i < el.lines.length - 1, ...(el.bullet ? { bullet: true } : {}) },
        }));
        slide.addText(runs, {
          x: el.x,
          y: el.y,
          w: el.w,
          h: el.h,
          fontFace: "Arial",
          fontSize: el.fontSize,
          bold: el.bold,
          color: el.color,
          align: el.align,
          valign: el.valign,
          ...(el.vert ? { vert: el.vert } : {}),
          margin: 0,
          fit: "shrink",
          paraSpaceAfter: el.bullet ? 8 : 0,
        });
      }
    }
    if (plan.notes) slide.addNotes(plan.notes);
  }

  const blob = (await pres.write({ outputType: "blob" })) as Blob;
  download(blob, safeFileName(deck.name, "pptx"));
}
