import type { ShapeKind } from "./present-model.mjs";

export interface ShapeDef {
  id: ShapeKind;
  label: string;
  pptx: string;
  path: string;
  line?: boolean;
  size: [number, number];
}
export const SHAPES: ShapeDef[];
export function findShape(kind: unknown): ShapeDef | undefined;
export function getShape(kind: unknown): ShapeDef;
