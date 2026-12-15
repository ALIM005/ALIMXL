import type { Theme } from "./present-model.mjs";

export interface MasterDecor {
  shape: string;
  x: number;
  y: number;
  w: number;
  h: number;
  fill: string;
  opacity?: number;
}
export const DESIGNED_MASTERS: Theme[];
export function decorColor(token: string, theme: Theme): string;
export function masterBackdrop(theme: Theme | null | undefined): string | null;
