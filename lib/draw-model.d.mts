export const DRAW_VERSION: number;
export const MAX_OBJECTS: number;
export const MAX_LAYERS: number;
export const MAX_POINTS: number;
export const MAX_TEXT: number;
export const MAX_NAME: number;
export const MAX_COORD: number;
export const MIN_PAGE: number;
export const MAX_PAGE: number;

export type DrawObjectType = "rect" | "ellipse" | "line" | "text" | "pencil";
export type DrawDash = "solid" | "dashed" | "dotted";
export type DrawFontFamily = "sans" | "serif" | "mono";
export type DrawTextAlign = "left" | "center" | "right";

export const OBJECT_TYPES: DrawObjectType[];
export const POINT_TYPES: DrawObjectType[];
export const DASHES: DrawDash[];
export const FONT_FAMILIES: DrawFontFamily[];
export const TEXT_ALIGNS: DrawTextAlign[];
export const PAGE_PRESETS: { id: string; label: string; width: number; height: number }[];

export interface DrawStyle {
  fill: string;
  stroke: string;
  strokeWidth: number;
  dash: DrawDash;
  opacity: number;
  fontSize: number;
  fontFamily: DrawFontFamily;
  bold: boolean;
  italic: boolean;
  align: DrawTextAlign;
}

export interface DrawObject {
  id: string;
  type: DrawObjectType;
  layer: string;
  name: string;
  hidden: boolean;
  locked: boolean;
  style: DrawStyle;
  x: number;
  y: number;
  w: number;
  h: number;
  rotation: number;
  groupId?: string;
  text?: string;
  points?: [number, number][];
  arrowStart?: boolean;
  arrowEnd?: boolean;
}

export interface DrawLayer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;
}

export interface DrawDocument {
  version: number;
  id: string;
  name: string;
  page: { width: number; height: number };
  layers: DrawLayer[];
  objects: DrawObject[];
  updatedAt: number;
}

export const DEFAULT_STYLE: Readonly<DrawStyle>;
export function makeId(prefix?: string): string;
export function normalizeStyle(raw: unknown, base?: DrawStyle): DrawStyle;
export function normalizeObject(raw: unknown, layerIds: string[] | null): DrawObject | null;
export function createObject(type: DrawObjectType, props?: Record<string, unknown>): DrawObject | null;
export function createDocument(options?: { name?: string; preset?: string; width?: number; height?: number }): DrawDocument;
export function normalizeDocument(raw: unknown): { doc: DrawDocument | null; dropped: number };
