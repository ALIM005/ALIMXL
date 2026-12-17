export type DocumentTypeStatus = "available" | "soon";

export interface DocumentType {
  readonly id: string;
  readonly label: string;
  readonly color: string;
  readonly icon: string;
  readonly path: string | null;
  readonly shortcut?: string;
  readonly status: DocumentTypeStatus;
}

export const DEFAULT_DOCUMENT_COLOR: string;
export const DOCUMENT_TYPES: readonly DocumentType[];
export const TEMPLATES_ENTRY: { readonly label: string; readonly color: string; readonly shortcut: string };
export function documentColorFor(label: string): string;
export function documentIconFor(label: string): string;
