import { contrastRatio } from "./present-model.mjs";

export function shapeTextColor(el) {
  if (el && typeof el.textColor === "string") return el.textColor;
  const fill = el && typeof el.fill === "string" ? el.fill : "#1A73E8";
  return contrastRatio(fill, "#FFFFFF") >= 3 ? "#FFFFFF" : "#000000";
}

export function elementTransform(el) {
  if (!el) return undefined;
  const parts = [];
  if (Number.isFinite(el.rotation) && el.rotation !== 0) parts.push("rotate(" + el.rotation + "deg)");
  if (el.flipH) parts.push("scaleX(-1)");
  if (el.flipV) parts.push("scaleY(-1)");
  return parts.length ? parts.join(" ") : undefined;
}

export function elementFx(el) {
  const css = {};
  if (!el) return css;
  if (Number.isFinite(el.opacity) && el.opacity < 1) css.opacity = el.opacity;
  if (el.shadow) css.filter = "drop-shadow(0.4cqw 0.5cqw 0.6cqw rgba(0,0,0,0.45))";
  return css;
}
