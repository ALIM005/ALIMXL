import type { Transition } from "./present-model.mjs";

export function transitionXml(transition: Transition | undefined | null): string;
export function injectTransition(xml: string, transition: Transition | undefined | null): string;
