import type { CSSProperties } from "react";
import type { Slide, SlideLayout, Theme } from "./present-model.mjs";

export type BackgroundKind = "none" | "color" | "gradient" | "image";
export const BACKGROUND_KINDS: { id: BackgroundKind; label: string }[];
export function backgroundKind(slide: Pick<Slide, "background" | "backgroundGradient" | "backgroundImage"> | null | undefined): BackgroundKind;
export function gradientCss(g: { from: string; to: string; angle: number }): string;
export function slideBackgroundStyle(
  theme: Theme,
  size: { w: number; h: number },
  slide: (Pick<Slide, "background" | "backgroundGradient" | "backgroundImage" | "masterBackground" | "masterObjects"> & { layout?: SlideLayout }) | null | undefined,
): CSSProperties;
