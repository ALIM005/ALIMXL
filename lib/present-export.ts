import { getShape } from "./present-shapes.mjs";
import { getSlideSize, getTheme } from "./present-model.mjs";
import type { Deck } from "./present-model.mjs";
import { planSlide, safeFileName } from "./present-export-plan.mjs";
import { injectTransition } from "./present-transition-xml.mjs";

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
  const size = getSlideSize(deck);
  pres.defineLayout({ name: "ALIMXL", width: size.inchW, height: size.inchH });
  pres.layout = "ALIMXL";
  pres.title = deck.name;
  pres.author = "ALIMXL Present";
  pres.company = "ALIMXL";
  const theme = getTheme(deck.themeId);

  for (const source of deck.slides) {
    const plan = planSlide(source, theme, size);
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
        const def = getShape(el.shape);
        const type = (pres.ShapeType as unknown as Record<string, typeof pres.ShapeType.rect>)[def.pptx] ?? pres.ShapeType.rect;
        if (def.line) {
          slide.addShape(type, { x: el.x, y: el.y + el.h / 2, w: el.w, h: 0, line: { color: el.fill, width: el.strokeWidth ?? 2.25, ...(def.dash ? { dashType: (def.dash === "dot" ? "sysDot" : "dash") as "sysDot" | "dash" } : {}), ...(def.heads === "start" || def.heads === "both" ? { beginArrowType: "triangle" as const } : {}), ...(def.heads === "end" || def.heads === "both" ? { endArrowType: "triangle" as const } : {}) } });
        } else {
          slide.addShape(type, { x: el.x, y: el.y, w: el.w, h: el.h, fill: { color: el.fill, ...(el.opacity !== undefined && el.opacity < 1 ? { transparency: Math.round((1 - el.opacity) * 100) } : {}) }, line: el.stroke ? { color: el.stroke, width: el.strokeWidth ?? 2.25 } : { type: "none" } });
        }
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
          fontFace: el.fontFace ?? "Arial",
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

  let blob = (await pres.write({ outputType: "blob" })) as Blob;
  if (deck.slides.some((s) => s.transition && s.transition.type !== "none")) {
    try {
      const { default: JSZip } = await import("jszip");
      const zip = await JSZip.loadAsync(blob);
      for (let n = 0; n < deck.slides.length; n += 1) {
        const transition = deck.slides[n].transition;
        if (!transition || transition.type === "none") continue;
        const path = "ppt/slides/slide" + (n + 1) + ".xml";
        const file = zip.file(path);
        if (!file) continue;
        zip.file(path, injectTransition(await file.async("string"), transition));
      }
      blob = await zip.generateAsync({ type: "blob", compression: "DEFLATE", mimeType: "application/vnd.openxmlformats-officedocument.presentationml.presentation" });
    } catch {
      // keep the file without transitions
    }
  }
  download(blob, safeFileName(deck.name, "pptx"));
}
