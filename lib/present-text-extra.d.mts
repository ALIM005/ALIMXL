import type { CSSProperties } from "react";

export type ExtraSuffix = "Strike" | "Shadow" | "Spacing" | "Script" | "Line" | "Gap" | "Indent" | "VAlign" | "Dir" | "Fill" | "List";
export interface ResolvedExtra {
  strike: boolean;
  shadow: boolean;
  spacing: number | null;
  script: "super" | "sub" | null;
  line: number | null;
  gap: number | null;
  indent: number | null;
  valign: "middle" | "bottom" | null;
  dir: "rtl" | null;
  fill: string | null;
  list: "none" | "number" | null;
}
export const ROLES: string[];
export const EXTRA_SUFFIXES: ExtraSuffix[];
export const EXTRA_KEYS: string[];
export const SPACING_OPTIONS: { id: string; label: string; em: number }[];
export const LINE_OPTIONS: { id: string; label: string; value: number }[];
export const GAP_OPTIONS: string[];
export const INDENT_OPTIONS: string[];
export function validExtra(key: string, value: unknown): string | null;
export function isExtraClear(key: string, value: unknown): boolean;
export function clearRolePatch(role: "title" | "body"): Record<string, null>;
export function resolveExtra(style: Record<string, string | undefined> | null | undefined, role: "title" | "body"): ResolvedExtra;
export function extraCss(ext: ResolvedExtra | null | undefined, underline?: boolean): CSSProperties;
export function justifyFor(valign: string | null | undefined): "center" | "flex-end" | undefined;
export function pxToCqw(px: number): string;
