import type { DrawDocument } from "./draw-model.mjs";
import type { Bounds } from "./draw-ops.mjs";

export const EMBED_MAX_SIDE: number;
export const EMBED_PADDING: number;
export function rasterSize(width: number, height: number, maxSide?: number): { width: number; height: number };
export function contentBox(doc: DrawDocument, padding?: number): Bounds;
export function cropSvg(svg: string, box: Bounds, size: { width: number; height: number }): string;
export function embedAltText(doc: DrawDocument): string;
