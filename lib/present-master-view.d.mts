import type { Deck, Slide } from "./present-model.mjs";
import type { TextStyle, TextStylePatch } from "./present-style.mjs";

export interface Footer {
  date?: string;
  text?: string;
  number?: boolean;
}
export interface FooterText {
  date: string;
  text: string;
  number: string;
}
export const MASTER_LEVELS: { text: string; scale: number; marker: "bullet" | "dash" }[];
export function normalizeFooter(raw: unknown): Footer | null;
export function footerLabels(footer: Footer | null | undefined, index: number): FooterText;
export function setMasterStyle(deck: Deck, patch: TextStylePatch | null): Deck;
export function setFooter(deck: Deck, patch: Partial<Footer>): Deck;
export function withMasterStyle(slide: Slide, deck: { masterStyle?: TextStyle } | null | undefined): Slide;
export function deckMasterFields(input: unknown): { masterStyle?: TextStyle; footer?: Footer };
