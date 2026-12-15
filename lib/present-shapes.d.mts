import type { ShapeKind } from "./present-model.mjs";

export interface ShapeDef {
  id: ShapeKind;
  label: string;
  pptx: string;
  path: string;
  cat: string;
  line?: boolean;
  evenodd?: boolean;
  heads?: "start" | "end" | "both";
  dash?: "dash" | "dot";
  size: [number, number];
}
export interface ShapeCategory {
  id: string;
  label: string;
}
export const SHAPES: ShapeDef[];
export const SHAPE_CATEGORIES: ShapeCategory[];
export function findShape(kind: unknown): ShapeDef | undefined;
export function getShape(kind: unknown): ShapeDef;
