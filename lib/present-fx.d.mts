import type { CSSProperties } from "react";
import type { SlideElement } from "./present-model.mjs";

export function shapeTextColor(el: Pick<SlideElement, "fill" | "textColor"> | null | undefined): string;
export function elementTransform(el: Pick<SlideElement, "rotation" | "flipH" | "flipV"> | null | undefined): string | undefined;
export function elementFx(el: Pick<SlideElement, "opacity" | "shadow"> | null | undefined): CSSProperties;
