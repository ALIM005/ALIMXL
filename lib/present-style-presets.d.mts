import type { TextStylePatch } from "./present-style.mjs";

export interface StyleItem {
  id: string;
  label: string;
  group: string;
  parent?: string;
  custom?: boolean;
  kind?: "drawing";
  font?: string;
  size?: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
  align?: "left" | "center" | "right" | "justify";
  color?: string;
  fill?: string;
  stroke?: string;
  strokeWidth?: number;
}
export type StylePreset = StyleItem;
export interface StylePreview {
  fontFamily: string | undefined;
  fontSize: string;
  fontWeight: number;
  fontStyle: "normal" | "italic";
  textDecoration: "none" | "underline";
  textAlign: "left" | "center" | "right" | "justify";
  color: string | undefined;
}
export interface StyleRow {
  item: StyleItem;
  level: number;
}
export interface StyleFilter {
  id: string;
  label: string;
}
export interface DrawingPatch {
  fill?: string;
  stroke: string | null;
  strokeWidth: number | null;
}
export const STYLE_GROUPS: string[];
export const STYLE_PRESETS: StyleItem[];
export const DRAWING_STYLES: StyleItem[];
export const STYLE_FILTERS: StyleFilter[];
export const MAX_CUSTOM_STYLES: number;
export function findPreset(id: string): StyleItem | null;
export function presetPatch(preset: StyleItem | null, role: "title" | "body"): TextStylePatch;
export function presetPreview(preset: StyleItem): StylePreview;
export function textMatches(preset: StyleItem | null, role: "title" | "body", textStyle: Record<string, string | undefined> | null | undefined): boolean;
export function drawingPatch(style: StyleItem | null): DrawingPatch;
export function drawingMatches(style: StyleItem | null, element: { type: string; fill?: string; stroke?: string; strokeWidth?: number } | null | undefined): boolean;
export function captureTextPreset(textStyle: Record<string, string | undefined> | null | undefined, role: "title" | "body", label: string, id: string): StyleItem;
export function captureDrawingStyle(element: { fill?: string; stroke?: string; strokeWidth?: number } | null | undefined, label: string, id: string): StyleItem;
export function cleanCustomStyles(raw: unknown): StyleItem[];
export function buildRows(items: StyleItem[], options?: { hierarchical?: boolean; filter?: string; isApplied?: (item: StyleItem) => boolean }): StyleRow[];
