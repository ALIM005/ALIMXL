export type FieldDef = {
  id: string;
  name: string;
  label: string;
  type: string;
  required: boolean;
  options: string[];
  placeholder: string;
};
export const FIELD_TYPES: readonly { id: string; label: string }[];
export function escapeXml(value: unknown): string;
export function fieldName(label: string, index?: number): string;
export function makeField(label: string, type?: string, index?: number): FieldDef;
export function uniqueNames(fields: readonly FieldDef[]): string[];
export function buildFormXml(options: { formName?: string; title?: string; fields?: readonly FieldDef[]; values?: Record<string, string> }): string;
export function buildFormSchema(options: { formName?: string; title?: string; fields?: readonly FieldDef[] }): string;
export function missingRequired(fields: readonly FieldDef[], values?: Record<string, string>): FieldDef[];
