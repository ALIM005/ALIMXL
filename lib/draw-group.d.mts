import type { DrawDocument } from "./draw-model.mjs";

export function groupOf(doc: DrawDocument, id: string): string | null;
export function expandSelection(doc: DrawDocument, ids: string[]): string[];
export function canGroup(doc: DrawDocument, ids: string[]): boolean;
export function canUngroup(doc: DrawDocument, ids: string[]): boolean;
export function groupObjects(doc: DrawDocument, ids: string[]): { doc: DrawDocument; groupId: string | null };
export function ungroupObjects(doc: DrawDocument, ids: string[]): DrawDocument;
export function selectionCentre(doc: DrawDocument, ids: string[]): { x: number; y: number } | null;
export function rotateObjects(doc: DrawDocument, ids: string[], deg: number): DrawDocument;
export function setRotation(doc: DrawDocument, id: string, angle: number): DrawDocument;
export function snapAngle(angle: number, step?: number): number;
