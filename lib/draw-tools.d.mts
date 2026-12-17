import type { DrawObject, DrawStyle } from "./draw-model.mjs";
import type { Bounds } from "./draw-ops.mjs";

export type DrawTool = "select" | "rect" | "ellipse" | "line" | "arrow" | "pencil" | "text";
export type DrawPoint = [number, number];
export type DrawCorner = "nw" | "ne" | "sw" | "se";

export const TOOLS: DrawTool[];
export const MIN_DRAG: number;
export const TOOL_KEYS: Record<string, DrawTool>;
export function fitText(text: string, fontSize: number): { w: number; h: number };
export function snapAngle(a: DrawPoint, b: DrawPoint): DrawPoint;
export function shapeFromDrag(tool: DrawTool, a: DrawPoint, b: DrawPoint, points: DrawPoint[], shift: boolean, defaults: DrawStyle): DrawObject | null;
export function isTooSmall(obj: DrawObject | null): boolean;
export function resizeFromCorner(box: Bounds, corner: DrawCorner, p: DrawPoint, keepRatio?: boolean): Bounds;
export function newTextObject(p: DrawPoint, defaults: DrawStyle): DrawObject | null;
