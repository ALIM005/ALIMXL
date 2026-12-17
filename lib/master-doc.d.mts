export type Section = { id: number; title: string; body: string; locked: boolean };
export type Master = { title: string; author: string; nextId: number; sections: Section[] };
export type TocEntry = { number: string; title: string; level: 1 | 2; anchor: string };
export type Block = { type: "p" | "h"; text: string };

export function createMaster(title?: string, author?: string): Master;
export function addSection(master: Master, title?: string, body?: string): Master;
export function updateSection(master: Master, id: number, patch: Partial<Pick<Section, "title" | "body" | "locked">>): Master;
export function removeSection(master: Master, id: number): Master;
export function moveSection(master: Master, id: number, delta: number): Master;
export function parseBody(body: string): Block[];
export function wordCount(text: string): number;
export function totalWords(master: Master): number;
export function buildToc(master: Master): TocEntry[];
export function escapeHtml(value: unknown): string;
export function compileHtml(master: Master, options?: { toc?: boolean }): string;
