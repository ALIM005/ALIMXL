import { SLIDE_HEIGHT, SLIDE_WIDTH } from "./present-model.mjs";
import { shapeTextColor } from "./present-fx.mjs";
import { resolveTextStyle } from "./present-style.mjs";
import { planArt, planDecor } from "./present-masters.mjs";
import { getLayoutDef } from "./present-layouts.mjs";

export const PPTX_WIDTH = 10;
export const PPTX_HEIGHT = 5.625;

const TITLE_PT = { title: 46, section: 43, content: 27 };
const BODY_PT = 19;

const r2 = (v) => Math.round(v * 100) / 100;

function hex(color) {
  return String(color).replace("#", "").toUpperCase();
}

function fxFields(el, withShadow) {
  const out = {};
  if (Number.isFinite(el.opacity) && el.opacity < 1) out.opacity = el.opacity;
  if (Number.isFinite(el.rotation) && el.rotation !== 0) out.rotate = ((Math.round(el.rotation) % 360) + 360) % 360;
  if (el.flipH) out.flipH = true;
  if (el.flipV) out.flipV = true;
  if (withShadow && el.shadow) out.shadow = true;
  return out;
}

function titleSize(layout, title) {
  const base = TITLE_PT[layout] ?? TITLE_PT.content;
  const scale = title.length > 90 ? 0.7 : title.length > 55 ? 0.85 : 1;
  return Math.round(base * scale);
}

export function safeFileName(name, ext) {
  const base = String(name ?? "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]+/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/^[.\-\s]+|[.\-\s]+$/g, "")
    .slice(0, 80);
  return `${base || "presentation"}.${ext}`;
}

function applyFrames(elements, frames, pageH) {
  const place = (el, box) => {
    if (!el || !box) return;
    Object.assign(el, { x: r2(box.x * PPTX_WIDTH), y: r2(box.y * pageH), w: r2(box.w * PPTX_WIDTH), h: r2(box.h * pageH), valign: "top" });
  };
  place(elements.find((el) => el.kind === "text" && el.role === "title"), frames.title);
  place(elements.find((el) => el.kind === "text" && el.role === "body"), frames.body);
  if (frames.title) {
    for (let i = elements.length - 1; i >= 0; i -= 1) if (elements[i].kind === "rect") elements.splice(i, 1);
  }
}

function applyExtra(el, ext, isTitleRole) {
  if (ext.strike) el.strike = true;
  if (ext.shadow) el.textShadow = true;
  if (ext.spacing !== null) el.charSpacing = r2(ext.spacing * el.fontSize);
  if (ext.script) el.script = ext.script;
  if (ext.line !== null) el.lineSpacingMultiple = ext.line;
  if (ext.gap !== null) el.paraSpaceAfter = r2(ext.gap * 0.5625);
  if (ext.valign) el.valign = ext.valign;
  if (ext.dir) el.rtl = true;
  if (ext.fill) el.fillColor = hex(ext.fill);
  if (isTitleRole) return;
  if (ext.list === "none") el.bullet = false;
  else if (ext.list === "number" && el.bullet) el.bulletType = "number";
  if (ext.indent !== null && el.bullet) el.indent = r2(ext.indent * 0.5625);
}

function footerElements(footer, theme, pageH) {
  const color = hex(theme.text);
  const y = r2(pageH - 0.42);
  const base = { kind: "text", y, h: 0.3, fontSize: 10, bold: false, color, valign: "middle", bullet: false };
  const out = [];
  if (footer.date) out.push({ ...base, x: 0.4, w: 2.4, lines: [footer.date], align: "left" });
  if (footer.text) out.push({ ...base, x: 3, w: 4, lines: [footer.text], align: "center" });
  if (footer.number) out.push({ ...base, x: 7.2, w: 2.4, lines: [footer.number], align: "right" });
  return out;
}

export function planSlide(slide, theme, pageSize, ctx = {}) {
  const pageH = pageSize?.inchH ?? PPTX_HEIGHT;
  const slideH = pageSize?.h ?? SLIDE_HEIGHT;
  const title = String(slide.title ?? "").trim();
  const lines = (slide.body ?? []).map((line) => String(line)).filter((line) => line.trim() !== "");
  const color = { title: hex(theme.title), text: hex(theme.text), accent: hex(theme.accent) };
  const elements = [];
  if (slide.masterObjects !== false) {
    elements.push(...planArt(theme, slide.layout, PPTX_WIDTH, pageH), ...planDecor(theme, slide.layout, PPTX_WIDTH, pageH));
  }
  const size = titleSize(slide.layout, title);

  if (slide.layout === "title") {
    if (title) {
      elements.push({ kind: "text", x: 0.9, y: 1.2, w: 8.2, h: 1.7, lines: [title], fontSize: size, bold: true, color: color.title, role: "title", align: "center", valign: "bottom", bullet: false });
    }
    elements.push({ kind: "rect", x: 4.4, y: 3.05, w: 1.2, h: 0.07, color: color.accent });
    if (lines.length) {
      elements.push({ kind: "text", x: 0.9, y: 3.3, w: 8.2, h: 1.3, lines, fontSize: BODY_PT, bold: false, color: color.text, role: "body", align: "center", valign: "top", bullet: false });
    }
  } else if (slide.layout === "section") {
    if (title) {
      elements.push({ kind: "text", x: 0.9, y: 1.7, w: 8.2, h: 1.9, lines: [title], fontSize: size, bold: true, color: color.title, role: "title", align: "left", valign: "bottom", bullet: false });
    }
    elements.push({ kind: "rect", x: 0.9, y: 3.72, w: 0.8, h: 0.07, color: color.accent });
    if (lines.length) {
      elements.push({ kind: "text", x: 0.9, y: 3.95, w: 8.2, h: 0.8, lines, fontSize: BODY_PT, bold: false, color: color.text, role: "body", align: "left", valign: "top", bullet: false });
    }
  } else {
    const def = getLayoutDef(slide.layout);
    const slots = [
      lines,
      ...(slide.more ?? []).map((group) =>
        (Array.isArray(group) ? group : []).map((line) => String(line)).filter((line) => line.trim() !== "")
      ),
    ];
    const bodyCount = def.regions.filter((region) => region.role === "body").length;
    const bodyPt = bodyCount >= 4 ? 13 : bodyCount >= 2 ? 15 : BODY_PT;
    let slot = 0;
    for (const region of def.regions) {
      const box = { x: r2(region.x * PPTX_WIDTH), y: r2(region.y * pageH), w: r2(region.w * PPTX_WIDTH), h: r2(region.h * pageH) };
      if (region.role === "title" || region.role === "vtitle") {
        const vertical = region.role === "vtitle";
        if (title) {
          elements.push({ kind: "text", ...box, lines: [title], fontSize: vertical ? Math.min(size, 28) : size, bold: true, color: color.title, role: "title", align: "left", valign: "top", bullet: false, ...(vertical ? { vert: "vert" } : {}) });
        }
        if (!vertical && title) {
          elements.push({ kind: "rect", x: box.x, y: r2(box.y + box.h + 0.06), w: 0.8, h: 0.05, color: color.accent });
        }
      } else if (region.role === "body") {
        const group = slots[slot] ?? [];
        slot += 1;
        if (!group.length) continue;
        const centered = slide.layout === "centered";
        elements.push({ kind: "text", ...box, lines: group, fontSize: centered ? 28 : bodyPt, bold: false, color: color.text, role: "body", align: centered ? "center" : "left", valign: centered ? "middle" : "top", bullet: !centered });
      }
    }
  }

  for (const el of slide.elements ?? []) {
        if (el.type === "shape") {
      elements.push({
        kind: "shape",
        shape: el.kind,
        x: (el.x * PPTX_WIDTH) / SLIDE_WIDTH,
        y: (el.y * pageH) / slideH,
        w: (el.w * PPTX_WIDTH) / SLIDE_WIDTH,
        h: (el.h * pageH) / slideH,
        fill: hex(el.fill),
        ...(el.stroke ? { stroke: hex(el.stroke) } : {}),
        ...(el.stroke || el.kind === "line" ? { strokeWidth: r2((el.strokeWidth ?? 4) * 0.5625) } : {}),
        ...fxFields(el, true),
      });
      if (el.text && el.kind !== "line") {
        elements.push({
          kind: "text",
          x: (el.x * PPTX_WIDTH) / SLIDE_WIDTH,
          y: (el.y * pageH) / slideH,
          w: (el.w * PPTX_WIDTH) / SLIDE_WIDTH,
          h: (el.h * pageH) / slideH,
          lines: String(el.text).split("\n"),
          fontSize: Math.max(8, Math.round((17 * (el.textSize ?? 100)) / 100)),
          bold: el.textBold === true,
          ...(el.textItalic ? { italic: true } : {}),
          color: hex(shapeTextColor(el)),
          align: el.textAlign ?? "center",
          valign: "middle",
          role: "decor",
          ...(fxFields(el, false).rotate ? { rotate: fxFields(el, false).rotate } : {}),
        });
      }
      continue;
    }
    if (el.type !== "image") continue;
    elements.push({
      kind: "image",
      x: (el.x * PPTX_WIDTH) / SLIDE_WIDTH,
      y: (el.y * pageH) / slideH,
      w: (el.w * PPTX_WIDTH) / SLIDE_WIDTH,
      h: (el.h * pageH) / slideH,
      data: el.src,
      alt: String(el.alt ?? ""),
      ...fxFields(el, false),
    });
  }

  if (theme.hero && slide.layout === "title") {
    for (const el of elements) {
      if (el.kind === "text" && el.role === "title") Object.assign(el, { x: 0.65, y: 1.2, w: 4.6, h: 2.1, align: "left", valign: "bottom", fontSize: Math.round(el.fontSize * 0.75) });
      else if (el.kind === "text" && el.role === "body") Object.assign(el, { x: 0.65, y: 3.62, w: 4.6, h: 1.2, align: "left" });
      else if (el.kind === "rect") Object.assign(el, { x: 0.65, y: 3.4 });
    }
  }
  if (slide.frames) applyFrames(elements, slide.frames, pageH);
  const textStyle = resolveTextStyle(slide, theme);
  for (const el of elements) {
    if (el.kind !== "text") continue;
    if (el.role === "decor") {
      delete el.role;
      continue;
    }
    const isTitleRole = el.role === "title";
    delete el.role;
    const scale = isTitleRole ? textStyle.titleScale : textStyle.bodyScale;
    if (scale !== 1) el.fontSize = Math.max(8, Math.round(el.fontSize * scale));
    el.color = hex(isTitleRole ? textStyle.titleColor : textStyle.textColor);
    const face = isTitleRole ? textStyle.titlePptx : textStyle.bodyPptx;
    if (face) el.fontFace = face;
    const al = isTitleRole ? textStyle.titleAlign : textStyle.bodyAlign;
    if (al) el.align = al;
    if (isTitleRole && textStyle.titleBold === false) el.bold = false;
    if (!isTitleRole && textStyle.bodyBold) el.bold = true;
    if (isTitleRole ? textStyle.titleItalic : textStyle.bodyItalic) el.italic = true;
    if (isTitleRole ? textStyle.titleUnderline : textStyle.bodyUnderline) el.underline = true;
    applyExtra(el, isTitleRole ? textStyle.ext.title : textStyle.ext.body, isTitleRole);
  }
  if (ctx.footer) elements.push(...footerElements(ctx.footer, theme, pageH));

  return {
    background: hex(slide.background ?? (slide.masterBackground === false ? "#FFFFFF" : theme.background)),
    ...(slide.backgroundGradient ? { backgroundGradient: { ...slide.backgroundGradient } } : {}),
    ...(slide.backgroundImage ? { backgroundImage: slide.backgroundImage } : {}),
    elements,
    notes: String(slide.notes ?? "").trim(),
  };
}
