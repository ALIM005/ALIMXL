import { masterBackgroundStyle } from "./present-masters.mjs";

export const BACKGROUND_KINDS = [
  { id: "none", label: "None" },
  { id: "color", label: "Color" },
  { id: "gradient", label: "Gradient" },
  { id: "image", label: "Image" },
];

export function backgroundKind(slide) {
  if (slide && slide.backgroundImage) return "image";
  if (slide && slide.backgroundGradient) return "gradient";
  if (slide && slide.background) return "color";
  return "none";
}

export function gradientCss(g) {
  return "linear-gradient(" + g.angle + "deg, " + g.from + ", " + g.to + ")";
}

export function slideBackgroundStyle(theme, size, slide) {
  let t = theme;
  if (slide && slide.masterBackground === false) t = { ...t, gradient: undefined, background: "#FFFFFF" };
  if (slide && slide.masterObjects === false) t = { ...t, decor: [], art: undefined };
  const style = { ...masterBackgroundStyle(t, size, slide ? slide.background : undefined, slide ? slide.layout : undefined) };
  if (slide && slide.backgroundImage) {
    style.backgroundImage = 'url("' + String(slide.backgroundImage).replace(/"/g, "%22") + '")';
    style.backgroundSize = "cover";
    style.backgroundPosition = "center";
    style.backgroundRepeat = "no-repeat";
  } else if (slide && slide.backgroundGradient) {
    style.backgroundImage = gradientCss(slide.backgroundGradient);
    style.backgroundSize = "100% 100%";
    style.backgroundPosition = "0 0";
    style.backgroundRepeat = "no-repeat";
  }
  return style;
}
