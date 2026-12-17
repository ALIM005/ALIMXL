export type FormulaNode =
  | { kind: "row" | "group"; nodes: FormulaNode[] }
  | { kind: "atom"; text: string; italic?: boolean }
  | { kind: "text"; value: string }
  | { kind: "frac"; num: FormulaNode; den: FormulaNode }
  | { kind: "sqrt"; body: FormulaNode }
  | { kind: "script"; base: FormulaNode; sup: FormulaNode | null; sub: FormulaNode | null }
  | { kind: "bigop"; op: string; sup: FormulaNode | null; sub: FormulaNode | null };

export function tokenize(input: string): { type: string; value?: string }[];
export function parseFormula(input: string): FormulaNode;
export function renderHtml(ast: FormulaNode): string;
export function plainText(ast: FormulaNode): string;
export const FORMULA_CSS: string;
