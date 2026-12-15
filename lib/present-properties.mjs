import { contrastRatio } from "./present-model.mjs";

export function hasLowContrast(background, theme) {
  try {
    return contrastRatio(background, theme.text) < 4.5 || contrastRatio(background, theme.title) < 3;
  } catch {
    return false;
  }
}
