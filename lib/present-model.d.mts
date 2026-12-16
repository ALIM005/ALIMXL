import type { TransitionId } from "./present-transitions.mjs";
import type { MasterArt, MasterDecor, ThemeFonts } from "./present-masters.mjs";
import type { TextStyle } from "./present-style.mjs";
import type { Footer } from "./present-master-view.mjs";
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
  | "three"
  | "wide-side"
  | "side-wide"
  | "one-over-three"
  | "section";
export const LAYOUTS: SlideLayout[];

export interface Theme {
  id: string;
  name: string;
  background: string;
  title: string;
  text: string;
  accent: string;
  group?: string;
  decor?: MasterDecor[];
  gradient?: string;
  sub?: string;
  hero?: boolean;
  fonts?: ThemeFonts;
  art?: MasterArt;
}
export const THEMES: Theme[];
export const MASTERS: Theme[];

export type ShapeKind =
  | "rect"
  | "ellipse"
  | "arrow"
  | "line"
  | "triangle"
  | "rtriangle"
  | "diamond"
  | "pentagon"
  | "hexagon"
  | "star"
  | "heart"
  | "plus"
  | "chevron"
  | "callout"
  | "dashline"
  | "dotline"
  | "linearrow"
  | "linearrow2"
  | "roundrect"
  | "octagon"
  | "trapezoid"
  | "parallelogram"
  | "frame"
  | "donut"
  | "cylinder"
  | "blockarc"
  | "smiley"
  | "sun"
  | "moon"
  | "bolt"
  | "gear"
  | "cloud"
  | "nosmoking"
  | "star4"
  | "star6"
  | "star8"
  | "leftarrow"
  | "uparrow"
  | "downarrow"
  | "leftrightarrow"
  | "updownarrow"
  | "quadarrow"
  | "bentarrow"
  | "homeplate"
  | "notchedarrow"
  | "arrowcallout"
  | "fc_process"
  | "fc_altprocess"
  | "fc_decision"
  | "fc_data"
  | "fc_predefined"
  | "fc_document"
  | "fc_terminator"
  | "fc_preparation"
  | "fc_manualinput"
  | "fc_manualop"
  | "fc_connector"
  | "fc_offpage"
  | "fc_collate"
  | "fc_merge"
  | "fc_extract"
  | "fc_delay"
  | "fc_display"
  | "fc_disk"
  | "fc_internal"
  | "fc_punchedcard"
  | "roundcallout"
  | "ellipsecallout";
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
  name?: string;
  stroke?: string;
  strokeWidth?: number;
  kind?: ShapeKind;
  fill?: string;
  opacity?: number;
  rotation?: number;
  flipH?: boolean;
  flipV?: boolean;
  shadow?: boolean;
  text?: string;
  textColor?: string;
  textSize?: number;
  textBold?: boolean;
  textItalic?: boolean;
  textAlign?: "left" | "right";
}

export type TransitionType = TransitionId;
export type TransitionSpeed = "slow" | "medium" | "fast";
export interface Transition {
  type: TransitionType;
  speed: TransitionSpeed;
  variant?: string;
  duration?: number;
  sound?: string;
  loop?: boolean;
  advance?: "click" | "auto";
  after?: number;
}
export const TRANSITION_TYPES: TransitionType[];
export const TRANSITION_SPEEDS: TransitionSpeed[];

export type AnimationEffect = "appear" | "fade" | "fly-in" | "zoom";
export type AnimationSpeed = "slow" | "medium" | "fast";
export interface SlideAnimation {
  id: string;
  target: string;
  effect: AnimationEffect;
  speed: AnimationSpeed;
}
export const ANIMATION_EFFECTS: AnimationEffect[];
export const ANIMATION_SPEEDS: AnimationSpeed[];

export interface Slide {
  id: string;
  layout: SlideLayout;
  title: string;
  name?: string;
  background?: string;
  backgroundGradient?: { from: string; to: string; angle: number };
  backgroundImage?: string;
  masterBackground?: boolean;
  masterObjects?: boolean;
  textStyle?: TextStyle;
  frames?: Partial<Record<"title" | "body", { x: number; y: number; w: number; h: number }>>;
  body: string[];
  notes: string;
  elements: SlideElement[];
  more?: string[][];
  transition?: Transition;
  animations?: SlideAnimation[];
}

export interface Deck {
  version: 1;
  id: string;
  name: string;
  themeId: string;
  slides: Slide[];
  format?: SlideFormatId;
  orientation?: SlideOrientation;
  masterStyle?: TextStyle;
  footer?: Footer;
}

export function makeId(prefix: string): string;
export function getTheme(themeId: string): Theme;
export function createSlide(layout?: SlideLayout): Slide;
export function createDeck(name?: string, themeId?: string): Deck;
export function createStarterDeck(name?: string, themeId?: string): Deck;
export function addSlide(deck: Deck, atIndex?: number, layout?: SlideLayout): Deck;
export function deleteSlide(deck: Deck, index: number): Deck;
export function moveSlide(deck: Deck, from: number, to: number): Deck;
export function duplicateSlide(deck: Deck, index: number): Deck;
export function updateSlide(
  deck: Deck,
  index: number,
  patch: { title?: string; body?: string[]; more?: string[][]; notes?: string; layout?: SlideLayout; name?: string; background?: string | null; backgroundGradient?: { from: string; to: string; angle: number } | null; backgroundImage?: string | null; masterBackground?: boolean | null; masterObjects?: boolean | null },
): Deck;
export function setTheme(deck: Deck, themeId: string): Deck;
export function renameDeck(deck: Deck, name: string): Deck;
export function setAllBackgrounds(deck: Deck, background: string | null): Deck;
export function isImageSource(src: unknown): boolean;
export function createImageElement(input: { src: string; width: number; height: number; alt?: string }): SlideElement;
export function createShapeElement(kind: ShapeKind, fill?: string): SlideElement;
export function addElement(deck: Deck, index: number, element: SlideElement): Deck;
export function updateElement(
  deck: Deck,
  index: number,
  id: string,
  patch: { x?: number; y?: number; w?: number; h?: number; alt?: string; fill?: string; name?: string; stroke?: string | null; strokeWidth?: number | null; opacity?: number | null; rotation?: number | null; flipH?: boolean | null; flipV?: boolean | null; shadow?: boolean | null; text?: string | null; textColor?: string | null; textSize?: number | null; textBold?: boolean | null; textItalic?: boolean | null; textAlign?: "left" | "center" | "right" | null },
): Deck;
export function deleteElement(deck: Deck, index: number, id: string): Deck;
export function sanitizeDeck(input: unknown): { ok: true; deck: Deck } | { ok: false; message: string };
export function contrastRatio(a: string, b: string): number;
export function normalizeTransition(raw: unknown): Transition;
export function setTransition(deck: Deck, index: number, patch: Partial<Transition>): Deck;
export function setAllTransitions(deck: Deck, transition: Transition): Deck;
export function addAnimation(deck: Deck, index: number, input: { target: string; effect?: AnimationEffect; speed?: AnimationSpeed }): Deck;
export function updateAnimation(deck: Deck, index: number, id: string, patch: { effect?: AnimationEffect; speed?: AnimationSpeed }): Deck;
export function removeAnimation(deck: Deck, index: number, id: string): Deck;
export function moveAnimation(deck: Deck, index: number, id: string, delta: number): Deck;
export function playableAnimations(slide: Slide | undefined): SlideAnimation[];

export type SlideFormatId = "wide" | "wide-10" | "standard" | "photo" | "square" | "a4" | "letter" | "legal";
export type SlideOrientation = "landscape" | "portrait";
export interface SlideFormat {
  id: SlideFormatId;
  name: string;
  ratio: number;
}
export interface SlideSize {
  w: number;
  h: number;
  ratio: number;
  inchW: number;
  inchH: number;
  format: SlideFormatId;
  orientation: SlideOrientation;
}
export const SLIDE_FORMATS: SlideFormat[];
export function getSlideSize(deck?: { format?: string; orientation?: string } | null): SlideSize;
export function setSlideFormat(deck: Deck, patch: { format?: string; orientation?: string }): Deck;
