import type { DrawDocument, DrawObject } from "./draw-model.mjs";

export type ArrangeAction = "front" | "forward" | "backward" | "back";
export type AlignAction = "left" | "center" | "right" | "top" | "middle" | "bottom";
export interface Bounds { x: number; y: number; w: number; h: number }
export interface DrawHistory { past: DrawDocument[]; present: DrawDocument; future: DrawDocument[]; limit: number }

export const ARRANGE_ACTIONS: ArrangeAction[];
export const ALIGN_ACTIONS: AlignAction[];
export function getObject(doc: DrawDocument, id: string): DrawObject | null;
export function getBounds(obj: DrawObject): Bounds;
export function selectionBounds(doc: DrawDocument, ids: string[]): Bounds | null;
export function addObject(doc: DrawDocument, obj: unknown): DrawDocument;
export function updateObject(doc: DrawDocument, id: string, patch: Record<string, unknown>): DrawDocument;
export function removeObjects(doc: DrawDocument, ids: string[]): DrawDocument;
export function moveObjects(doc: DrawDocument, ids: string[], dx: number, dy: number): DrawDocument;
export function resizeObject(doc: DrawDocument, id: string, bounds: Bounds): DrawDocument;
export function reorderObject(doc: DrawDocument, id: string, action: ArrangeAction): DrawDocument;
export function duplicateObjects(doc: DrawDocument, ids: string[], offset?: number): { doc: DrawDocument; ids: string[] };
export function alignObjects(doc: DrawDocument, ids: string[], how: AlignAction, frame?: "page" | "selection"): DrawDocument;
export function hitTest(doc: DrawDocument, x: number, y: number, tolerance?: number): DrawObject | null;
export function createHistory(doc: DrawDocument, limit?: number): DrawHistory;
export function commit(history: DrawHistory, doc: DrawDocument): DrawHistory;
export function undo(history: DrawHistory): DrawHistory;
export function redo(history: DrawHistory): DrawHistory;
export function canUndo(history: DrawHistory): boolean;
export function canRedo(history: DrawHistory): boolean;
