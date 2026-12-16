import type { Deck } from "./present-model.mjs";

export type FrameRole = "title" | "body";
export interface Frame {
  x: number;
  y: number;
  w: number;
  h: number;
}
export type Frames = Partial<Record<FrameRole, Frame>>;
export const FRAME_ROLES: FrameRole[];
export const MIN_FRAME: number;
export function cleanFrame(raw: unknown): Frame | null;
export function cleanFrames(raw: unknown): Frames;
export function framesField(raw: unknown): { frames?: Frames };
export function setSlideFrame(deck: Deck, index: number, role: FrameRole, frame: Frame | null): Deck;
export function resetSlideFrames(deck: Deck, index: number): Deck;
