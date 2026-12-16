import type { Deck, Theme } from "./present-model.mjs";

import type { ResolvedExtra } from "./present-text-extra.mjs";

export type TextStyleKey = `${"title" | "body"}${"Strike" | "Shadow" | "Spacing" | "Script" | "Line" | "Gap" | "Indent" | "VAlign" | "Dir" | "Fill" | "List"}` | "titleFont" | "bodyFont" | "titleSize" | "bodySize" | "titleColor" | "textColor" | "titleAlign" | "bodyAlign" | "titleBold" | "bodyBold" | "titleItalic" | "bodyItalic" | "titleUnderline" | "bodyUnderline";
export type TextStyle = Partial<Record<TextStyleKey, string>>;
export type TextStylePatch = Partial<Record<TextStyleKey, string | null>>;
export interface TextFont {
  id: string;
  name: string;
  css: string | null;
  pptx: string;
}
export interface TextSizeDef {
  id: string;
  name: string;
  scale: number;
}
export interface ResolvedTextStyle {
  titleFont: string | null;
  bodyFont: string | null;
  titlePptx: string | null;
  bodyPptx: string | null;
  titleScale: number;
  bodyScale: number;
  titleColor: string;
  textColor: string;
  titleAlign: "left" | "center" | "right" | "justify" | null;
  bodyAlign: "left" | "center" | "right" | "justify" | null;
  titleBold: boolean | null;
  bodyBold: boolean | null;
  titleItalic: boolean | null;
  bodyItalic: boolean | null;
  titleUnderline: boolean | null;
  bodyUnderline: boolean | null;
  ext: { title: ResolvedExtra; body: ResolvedExtra };
}
export const TEXT_FONTS: TextFont[];
export const TEXT_SIZES: TextSizeDef[];
export const TEXT_STYLE_KEYS: TextStyleKey[];
export function sizeScale(id: string | null | undefined): number;
export function sizePercent(id: string | null | undefined): number;
export function pctSizeId(percent: number): string | null;
export function cleanTextStyle(raw: unknown): TextStyle;
export function mergeTextStyle(current: TextStyle | undefined, patch: TextStylePatch | null): TextStyle;
export function resolveTextStyle(slide: { textStyle?: TextStyle } | null | undefined, theme: Theme): ResolvedTextStyle;
export function setSlideTextStyle(deck: Deck, index: number, patch: TextStylePatch | null): Deck;
export function setAllTextStyles(deck: Deck, style: TextStyle | null): Deck;
