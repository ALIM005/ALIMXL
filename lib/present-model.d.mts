export const SLIDE_WIDTH: number;
export const SLIDE_HEIGHT: number;
export const MAX_SLIDES: number;
export const DEFAULT_THEME_ID: string;

export type SlideLayout = "title" | "content" | "section";
export const LAYOUTS: SlideLayout[];

export interface Theme {
  id: string;
  name: string;
  background: string;
  title: string;
  text: string;
  accent: string;
}
export const THEMES: Theme[];

export interface Slide {
  id: string;
  layout: SlideLayout;
  title: string;
  body: string[];
  notes: string;
}

export interface Deck {
  version: 1;
  id: string;
  name: string;
  themeId: string;
  slides: Slide[];
}

export function makeId(prefix: string): string;
export function getTheme(themeId: string): Theme;
export function createSlide(layout?: SlideLayout): Slide;
export function createDeck(name?: string, themeId?: string): Deck;
export function addSlide(deck: Deck, atIndex?: number, layout?: SlideLayout): Deck;
export function deleteSlide(deck: Deck, index: number): Deck;
export function moveSlide(deck: Deck, from: number, to: number): Deck;
export function duplicateSlide(deck: Deck, index: number): Deck;
export function updateSlide(
  deck: Deck,
  index: number,
  patch: { title?: string; body?: string[]; notes?: string; layout?: SlideLayout },
): Deck;
export function setTheme(deck: Deck, themeId: string): Deck;
export function renameDeck(deck: Deck, name: string): Deck;
export function sanitizeDeck(input: unknown): { ok: true; deck: Deck } | { ok: false; message: string };
export function contrastRatio(a: string, b: string): number;
