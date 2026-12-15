import type { Deck, Slide, SlideElement } from "./present-model.mjs";

export function slideLabel(slide: Partial<Slide> | undefined, index: number): string;
export function elementLabel(el: Partial<SlideElement> | undefined): string;
export function filterSlides(deck: Deck, query: string): { index: number; label: string }[];
export function filterElements(slide: Slide | undefined, query: string): { id: string; label: string; type: "image" | "shape" }[];
