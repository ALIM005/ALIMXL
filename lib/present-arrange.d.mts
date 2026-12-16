import type { Deck, SlideElement } from "./present-model.mjs";

export type ArrangeAction = "front" | "forward" | "backward" | "back";
export type AlignAction = "left" | "center" | "right" | "top" | "middle" | "bottom";
export const ARRANGE_ACTIONS: ArrangeAction[];
export const ALIGN_ACTIONS: AlignAction[];
export function reorderElement(deck: Deck, index: number, id: string, action: ArrangeAction): Deck;
export function alignElement(deck: Deck, index: number, id: string, how: AlignAction): Deck;
export function cloneElement(element: SlideElement | null | undefined, offset?: number): SlideElement | null;
export function pasteElement(deck: Deck, index: number, element: SlideElement | null | undefined): Deck;
