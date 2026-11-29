// Type declarations for lib/missing-features/index.mjs (page.tsx = manager, this engine = worker).
export type FeatureResult<T = unknown> = { ok: true; id: string; result: T } | { ok: false; id: string; error: string };
export function listFeatures(): string[];
export function hasFeature(id: string): boolean;
export function runFeature<T = unknown>(id: string, payload?: Record<string, unknown>): FeatureResult<T>;
export const MISSING_FUNCTION_NAMES: string[];
export function evalMissingFunction(node: { name: string; [k: string]: unknown }, helpers: Record<string, unknown>): unknown;
declare const _default: { listFeatures: typeof listFeatures; hasFeature: typeof hasFeature; runFeature: typeof runFeature };
export default _default;

export function buildOds(sheets: { name: string; rows: unknown[][] }[]): Uint8Array;
export function buildOdsContent(sheets: { name: string; rows: unknown[][] }[]): string;
export function readOds(JSZip: unknown, bytes: Uint8Array | ArrayBuffer): Promise<{ name: string; rows: unknown[][] }[]>;
export function buildChartXml(chart: Record<string, unknown>): string;
export function buildDrawingXml(anchors: Record<string, number>[]): string;
export function buildDrawingRels(count: number, firstChartNo?: number): string;
export function injectCharts(zip: unknown, sheetPath: string, charts: { xml: string; anchor: Record<string, number> }[]): Promise<unknown>;
export function zipStore(files: { name: string; data: string | Uint8Array }[]): Uint8Array;
export function crc32(buf: Uint8Array): number;
export function evaluateMissingSpill(name: string, args: unknown[], context: Record<string, unknown>): unknown;
export const MISSING_SPILL_NAMES: string[];
