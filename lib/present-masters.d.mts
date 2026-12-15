import type { Theme } from "./present-model.mjs";

export interface MasterDecor {
  type?: "shape" | "box" | "chip" | "text" | "hline";
  only?: "title";
  shape?: string;
  x: number;
  y: number;
  w?: number;
  h?: number;
  hu?: number;
  r?: number;
  sw?: number;
  size?: number;
  padx?: number;
  text?: string;
  font?: "sans" | "serif" | "mono";
  weight?: number;
  anchor?: "start" | "middle" | "end";
  ls?: number;
  fill?: string;
  stroke?: string;
  textFill?: string;
  opacity?: number;
}
export interface MasterArt {
  src: string;
  x: number;
  y: number;
  w: number;
  ar: number;
}
export interface ThemeFonts {
  title: string;
  body: string;
  titlePptx: string;
  bodyPptx: string;
}
export interface MasterBackground {
  backgroundColor: string;
  backgroundImage?: string;
  backgroundSize?: string;
  backgroundPosition?: string;
  backgroundRepeat?: string;
}
type SizeLike = { w: number; h: number };
export const DESIGNED_MASTERS: Theme[];
export function decorColor(token: string, theme: Theme): string;
export function textWidth(d: MasterDecor): number;
export function chipSize(d: MasterDecor): { w: number; h: number };
export function masterBackdrop(theme: Theme | null | undefined, size?: SizeLike, layout?: string): string | null;
export function masterBackgroundStyle(theme: Theme, size: SizeLike | undefined, override: string | undefined, layout: string | undefined): MasterBackground;
export function planDecor(theme: Theme, layout: string | undefined, width: number, height: number): Record<string, unknown>[];
export function planArt(theme: Theme, layout: string | undefined, width: number, height: number): Record<string, unknown>[];
