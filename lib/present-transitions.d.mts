import type { CSSProperties } from "react";

export type TransitionId =
  | "none" | "wipe" | "wheel" | "uncover" | "bars" | "checkers" | "shape" | "box" | "wedge" | "venetian" | "fade" | "cut"
  | "cover" | "dissolve" | "random" | "comb" | "push" | "split" | "diagonal" | "tiles" | "cube" | "circles" | "helix" | "fall"
  | "turnaround" | "iris" | "turndown" | "rochade" | "venetian3d" | "static" | "finedissolve" | "vortex" | "ripple" | "glitter"
  | "honeycomb" | "newsflash";
export interface TransitionVariant {
  id: string;
  label: string;
}
export interface TransitionDef {
  id: TransitionId;
  label: string;
  variants: TransitionVariant[];
}
export const TRANSITIONS: TransitionDef[];
export const TRANSITION_IDS: TransitionId[];
export function findTransition(id: string): TransitionDef | undefined;
export function defaultVariant(id: string): string | null;
export function validVariant(id: string, variant: unknown): boolean;
export function speedSeconds(speed: string | undefined): number;
export function transitionMs(transition: { speed?: string; duration?: number } | null | undefined): number;
export function transitionFrames(id: string, variant: string | null | undefined, width?: number, height?: number): Keyframe[];
export function transitionPreviewStyle(id: string): CSSProperties;
export function pickRandomTransition(random?: () => number): TransitionId;
export function runTransition(el: HTMLElement | null | undefined, transition: { type: string; variant?: string; speed?: string; duration?: number } | null | undefined): () => void;
