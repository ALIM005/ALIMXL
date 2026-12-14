export const SLIDE_WIDTH: number;
export const SLIDE_HEIGHT: number;
export const MAX_SLIDES: number;
export const MAX_ELEMENTS: number;
export const MAX_IMAGE_CHARS: number;
export const DEFAULT_THEME_ID: string;

export type SlideLayout =
  | "blank"
  | "title"
  | "content"
  | "two-content"
  | "title-only"
  | "centered"
  | "two-left-one-right"
  | "one-left-two-right"
  | "two-over-one"
  | "one-over-one"
  | "four"
  | "six"
  | "vtitle-two"
  | "vtitle-one"
  | "title-vtext"
  | "title-columns"
  | "section";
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

export type ShapeKind = "rect" | "ellipse" | "arrow";
export const SHAPE_KINDS: ShapeKind[];

export interface SlideElement {
  id: string;
  type: "image" | "shape";
  x: number;
  y: number;
  w: number;
  h: number;
  src?: string;
  alt?: string;
  kind?: ShapeKind;
  fill?: string;
}

export interface Slide {
  id: string;
  layout: SlideLayout;
  title: string;
  body: string[];
  notes: string;
  elements: SlideElement[];
  more?: string[][];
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
  patch: { title?: string; body?: string[]; more?: string[][]; notes?: string; layout?: SlideLayout },
): Deck;
export function setTheme(deck: Deck, themeId: string): Deck;
export function renameDeck(deck: Deck, name: string): Deck;
export function isImageSource(src: unknown): boolean;
export function createImageElement(input: { src: string; width: number; height: number; alt?: string }): SlideElement;
export function createShapeElement(kind: ShapeKind, fill?: string): SlideElement;
export function addElement(deck: Deck, index: number, element: SlideElement): Deck;
export function updateElement(
  deck: Deck,
  index: number,
  id: string,
  patch: { x?: number; y?: number; w?: number; h?: number; alt?: string; fill?: string },
): Deck;
export function deleteElement(deck: Deck, index: number, id: string): Deck;
export function sanitizeDeck(input: unknown): { ok: true; deck: Deck } | { ok: false; message: string };
export function contrastRatio(a: string, b: string): number;
