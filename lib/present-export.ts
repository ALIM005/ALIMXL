import { getShape } from "./present-shapes.mjs";
import { getSlideSize, getTheme } from "./present-model.mjs";
import type { Deck } from "./present-model.mjs";
import { planSlide, safeFileName } from "./present-export-plan.mjs";
import { injectTransition } from "./present-transition-xml.mjs";
import { footerLabels } from "./present-master-view.mjs";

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

const artCache = new Map<string, string>();

async function toDataUrl(src?: string): Promise<string> {
  if (!src) return "";
  const cached = artCache.get(src);
  if (cached) return cached;
  try {
    const blob = await (await fetch(src)).blob();
    const bitmap = await createImageBitmap(blob);
    const canvas = document.createElement("canvas");
    canvas.width = bitmap.width;
    canvas.height = bitmap.height;
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0);
    const url = canvas.toDataURL("image/png");
    artCache.set(src, url);
    return url;
  } catch {
    return "";
  }
}

function gradientDataUrl(g: { from: string; to: string; angle: number }, ratio: number): string {
  const w = 1280;
  const h = Math.max(1, Math.round(w / ratio));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return "";
  const t = (g.angle * Math.PI) / 180;
  const dx = Math.sin(t);
  const dy = -Math.cos(t);
  const len = Math.abs(w * dx) + Math.abs(h * dy);
  const gradient = ctx.createLinearGradient(w / 2 - (dx * len) / 2, h / 2 - (dy * len) / 2, w / 2 + (dx * len) / 2, h / 2 + (dy * len) / 2);
  gradient.addColorStop(0, g.from);
  gradient.addColorStop(1, g.to);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, w, h);
  return canvas.toDataURL("image/png");
}

const TEXT_SHADOW = { type: "outer" as const, color: "000000", opacity: 0.45, blur: 2, offset: 2, angle: 45 };
const SHAPE_SHADOW = { type: "outer" as const, color: "000000", opacity: 0.4, blur: 6, offset: 4, angle: 45 };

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

  for (const [index, source] of deck.slides.entries()) {
    const plan = planSlide(source, theme, size, { footer: footerLabels(deck.footer, index) });
    const slide = pres.addSlide();
    slide.background = { color: plan.background };
    if (plan.backgroundImage) {
      const bg = await toDataUrl(plan.backgroundImage);
      if (bg) slide.background = { data: bg };
    } else if (plan.backgroundGradient) {
      const bg = gradientDataUrl(plan.backgroundGradient, size.ratio);
      if (bg) slide.background = { data: bg };
    }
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
        const fx = { ...(el.rotate ? { rotate: el.rotate } : {}), ...(el.flipH ? { flipH: true } : {}), ...(el.flipV ? { flipV: true } : {}) };
        if (def.line) {
          slide.addShape(type, { x: el.x, y: el.y + el.h / 2, w: el.w, h: 0, ...fx, line: { color: el.fill, width: el.strokeWidth ?? 2.25, ...(def.dash ? { dashType: (def.dash === "dot" ? "sysDot" : "dash") as "sysDot" | "dash" } : {}), ...(def.heads === "start" || def.heads === "both" ? { beginArrowType: "triangle" as const } : {}), ...(def.heads === "end" || def.heads === "both" ? { endArrowType: "triangle" as const } : {}) } });
        } else {
          slide.addShape(type, { x: el.x, y: el.y, w: el.w, h: el.h, ...fx, ...(el.shadow ? { shadow: SHAPE_SHADOW } : {}), ...(el.radius ? { rectRadius: el.radius } : {}), fill: { color: el.fill, ...(el.opacity !== undefined && el.opacity < 1 ? { transparency: Math.round((1 - el.opacity) * 100) } : {}) }, line: el.stroke ? { color: el.stroke, width: el.strokeWidth ?? 2.25 } : { type: "none" } });
        }
      } else if (el.kind === "image") {
        const imageData = el.data || (await toDataUrl(el.src));
        if (imageData) slide.addImage({ data: imageData, x: el.x, y: el.y, w: el.w, h: el.h, altText: el.alt, ...(el.rotate ? { rotate: el.rotate } : {}), ...(el.flipH ? { flipH: true } : {}), ...(el.flipV ? { flipV: true } : {}), ...(el.opacity !== undefined && el.opacity < 1 ? { transparency: Math.round((1 - el.opacity) * 100) } : {}) });
      } else {
        const bulletOption = el.bullet
          ? el.bulletType === "number" || el.indent !== undefined
            ? { bullet: { ...(el.bulletType === "number" ? { type: "number" as const } : {}), ...(el.indent !== undefined ? { indent: el.indent + 18 } : {}) } }
            : { bullet: true }
          : {};
        const runs = el.lines.map((text, i) => ({
          text,
          options: { breakLine: i < el.lines.length - 1, ...bulletOption },
        }));
        const textOptions = {
          x: el.x,
          y: el.y,
          w: el.w,
          h: el.h,
          fontFace: el.fontFace ?? "Arial",
          fontSize: el.fontSize,
          bold: el.bold,
          ...(el.italic ? { italic: true } : {}),
          ...(el.underline ? { underline: { style: "sng" as const } } : {}),
          ...(el.strike ? { strike: "sngStrike" as const } : {}),
          ...(el.textShadow ? { shadow: TEXT_SHADOW } : {}),
          ...(el.charSpacing !== undefined ? { charSpacing: el.charSpacing } : {}),
          ...(el.script === "super" ? { superscript: true } : {}),
          ...(el.script === "sub" ? { subscript: true } : {}),
          ...(el.lineSpacingMultiple !== undefined ? { lineSpacingMultiple: el.lineSpacingMultiple } : {}),
          ...(el.rtl ? { rtlMode: true } : {}),
          ...(el.fillColor ? { fill: { color: el.fillColor } } : {}),
          ...(el.rotate ? { rotate: el.rotate } : {}),
          color: el.color,
          align: el.align,
          valign: el.valign,
          ...(el.vert ? { vert: el.vert } : {}),
          margin: 0,
          fit: "shrink",
          paraSpaceAfter: el.paraSpaceAfter ?? (el.bullet ? 8 : 0),
        };
        slide.addText(runs, textOptions as never);
      }
    }
    if (plan.notes) slide.addNotes(plan.notes);
  }

  let blob = (await pres.write({ outputType: "blob" })) as Blob;
  if (deck.slides.some((s) => !!s.transition)) {
    try {
      const { default: JSZip } = await import("jszip");
      const zip = await JSZip.loadAsync(blob);
      for (let n = 0; n < deck.slides.length; n += 1) {
        const transition = deck.slides[n].transition;
        if (!transition) continue;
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
