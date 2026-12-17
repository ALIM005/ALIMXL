import type { DrawDocument } from "./draw-model.mjs";

export function escapeXml(text: string): string;
export function documentToSvg(doc: DrawDocument, options?: { background?: string }): string;
