export type AiCell = { value: string; bold?: boolean; bg?: string };
export type AiSheetSpec = {
  name: string;
  cells: Record<string, AiCell>;
  colWidths: Record<number, number>;
  frozenRows: number;
};

export type TimesheetMapping = {
  sourceSheet: string;
  firstDataRow: number;
  lastDataRow: number;
  nameCol: string;
  idCol?: string;
  deptCol?: string;
  dayFromCol: string;
  dayToCol: string;
  presentCodes: string[];
  absentCodes: string[];
  halfDayCodes: string[];
  overtimeCol?: string;
  basicCol?: string;
};

export const LIMITS = { maxEmployees: 500, maxCells: 8000 };
const COL = /^[A-Z]{1,3}$/;
const CODE = /^[\p{L}\p{N}.\-]{1,6}$/u;
const INPUT_BG = 'FFF9DE';
const HEAD_BG = 'DDEBF7';
const L = 'ABCDEFGHIJKL';

const colIdx = (c: string) =>
  [...c].reduce((n, ch) => n * 26 + ch.charCodeAt(0) - 64, 0);

export function parseMapping(raw: unknown): TimesheetMapping {
  if (!raw || typeof raw !== 'object') throw new Error('Invalid mapping');
  const r = raw as Record<string, unknown>;
  const col = (v: unknown, required = true) => {
    if (v == null || v === '') {
      if (required) throw new Error('Missing column');
      return undefined;
    }
    const s = String(v).toUpperCase();
    if (!COL.test(s)) throw new Error(`Bad column: ${s}`);
    return s;
  };
  const row = (v: unknown) => {
    const n = Number(v);
    if (!Number.isInteger(n) || n < 1 || n > 1_000_000) throw new Error('Bad row number');
    return n;
  };
  const codes = (v: unknown) =>
    Array.isArray(v) ? v.map(String).filter((c) => CODE.test(c)).slice(0, 8) : [];

  const sheet = String(r.sourceSheet ?? '');
  if (!sheet || sheet.length > 31 || /[?!']/.test(sheet)) throw new Error('Bad sheet name');

  const m: TimesheetMapping = {
    sourceSheet: sheet,
    firstDataRow: row(r.firstDataRow),
    lastDataRow: row(r.lastDataRow),
    nameCol: col(r.nameCol)!,
    idCol: col(r.idCol, false),
    deptCol: col(r.deptCol, false),
    dayFromCol: col(r.dayFromCol)!,
    dayToCol: col(r.dayToCol)!,
    presentCodes: codes(r.presentCodes),
    absentCodes: codes(r.absentCodes),
    halfDayCodes: codes(r.halfDayCodes),
    overtimeCol: col(r.overtimeCol, false),
    basicCol: col(r.basicCol, false),
  };

  const n = m.lastDataRow - m.firstDataRow + 1;
  if (n < 1 || n > LIMITS.maxEmployees) throw new Error('Employee count out of range');
  if (colIdx(m.dayFromCol) > colIdx(m.dayToCol)) throw new Error('Day columns are reversed');
  if (m.presentCodes.length === 0) throw new Error('Present codes required');

  const all = [...m.presentCodes, ...m.absentCodes, ...m.halfDayCodes].map((c) => c.toLowerCase());
  if (new Set(all).size !== all.length) throw new Error('A code is used in more than one list');
  return m;
}

const q = (name: string) =>
  /^[A-Za-z_][A-Za-z0-9_]*$/.test(name) && !/^[A-Za-z]{1,3}[0-9]+$/.test(name)
    ? name
    : `'${name}'`;

export function buildSalarySpec(m: TimesheetMapping): AiSheetSpec {
  const cells: Record<string, AiCell> = {};
  const set = (k: string, value: string, x: Omit<AiCell, 'value'> = {}) => {
    if (value === '' && !x.bg && !x.bold) return;
    cells[k] = { value, ...x };
  };
  const src = q(m.sourceSheet);
  const ref = (c: string, tr: number) => `=${src}!${c}${tr}`;
  const countExpr = (codes: string[], tr: number) =>
    codes
      .map((c) => `COUNTIF(${src}!${m.dayFromCol}${tr}:${m.dayToCol}${tr},"${c}")`)
      .join('+');

  set('A1', 'Salary Sheet', { bold: true });
  set('A2', 'Days in month'); set('B2', '30', { bg: INPUT_BG });
  set('A3', 'Hours per day'); set('B3', '8', { bg: INPUT_BG });
  set('A4', 'OT rate multiplier'); set('B4', '1', { bg: INPUT_BG });
  if (m.absentCodes.length === 0 && m.halfDayCodes.length === 0) {
    set('A5', 'Absent days were not mapped. Enter them manually in column G.', { bold: true });
  }

  ['SL', 'Emp ID', 'Name', 'Department', 'Basic', 'Present', 'Absent', 'OT hours',
   'Per-day', 'Absent deduction', 'OT pay', 'Net payable']
    .forEach((h, i) => set(`${L[i]}6`, h, { bold: true, bg: HEAD_BG }));

  const n = m.lastDataRow - m.firstDataRow + 1;
  for (let i = 0; i < n; i++) {
    const r = 7 + i;
    const tr = m.firstDataRow + i;
    set(`A${r}`, String(i + 1));
    set(`B${r}`, m.idCol ? ref(m.idCol, tr) : '');
    set(`C${r}`, ref(m.nameCol, tr));
    set(`D${r}`, m.deptCol ? ref(m.deptCol, tr) : '');
    set(`E${r}`, m.basicCol ? ref(m.basicCol, tr) : '', m.basicCol ? {} : { bg: INPUT_BG });
    set(`F${r}`, '=' + countExpr(m.presentCodes, tr));

    const parts: string[] = [];
    if (m.absentCodes.length) parts.push(countExpr(m.absentCodes, tr));
    if (m.halfDayCodes.length) parts.push(`0.5*(${countExpr(m.halfDayCodes, tr)})`);
    set(`G${r}`, parts.length ? '=' + parts.join('+') : '', parts.length ? {} : { bg: INPUT_BG });

    set(`H${r}`, m.overtimeCol ? ref(m.overtimeCol, tr) : '0');
    set(`I${r}`, `=IF($B$2>0,E${r}/$B$2,0)`);
    set(`J${r}`, `=ROUND(I${r}*G${r},0)`);
    set(`K${r}`, `=IF($B$3>0,ROUND(I${r}/$B$3*H${r}*$B$4,0),0)`);
    set(`L${r}`, `=E${r}-J${r}+K${r}`);
  }

  const t = 7 + n;
  set(`A${t}`, 'Total', { bold: true });
  for (const c of 'EFGHJKL') set(`${c}${t}`, `=SUM(${c}7:${c}${t - 1})`, { bold: true });

  if (Object.keys(cells).length > LIMITS.maxCells) throw new Error('Too many cells');
  return { name: 'Salary', cells, colWidths: { 2: 180, 3: 140 }, frozenRows: 6 };
}
