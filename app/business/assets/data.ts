import { nextEntryId, round2 } from "../accounting/data";
import type { Account, Entry, JLine } from "../accounting/data";

export const AST_KEY = "alimxl.assets.register.v1";
export const MNT_KEY = "alimxl.assets.maintenance.v1";
export const ASG_KEY = "alimxl.assets.assignments.v1";

export const CATEGORIES = ["Machinery", "Vehicle", "IT equipment", "Furniture", "Building", "Tools", "Other"];
export const FUNDING = ["Owner capital (opening asset)", "Bank", "Cash", "Payable (supplier)", "Already recorded in books"];
export const MNT_TYPES = ["Preventive", "Corrective", "Inspection"] as const;

export type Method = "SL" | "DDB";
export type AStatus = "Active" | "In repair" | "Disposed";

export interface Disposal {
  date: string;
  proceeds: number;
  method: string;
  kind: "Sold" | "Scrapped";
}

export interface Asset {
  id: string;
  name: string;
  category: string;
  tag: string;
  location: string;
  purchase: string;
  cost: number;
  residual: number;
  lifeMonths: number;
  method: Method;
  status: AStatus;
  warranty: string;
  serviceEvery: number;
  funding: string;
  notes: string;
  disposal: Disposal | null;
}

export interface Maintenance {
  id: string;
  asset: string;
  type: (typeof MNT_TYPES)[number];
  date: string;
  cost: number;
  by: string;
  hours: number;
  note: string;
}

export interface Assignment {
  id: string;
  asset: string;
  staff: string;
  from: string;
  to: string;
  note: string;
}

const DAY = 86400000;
export const addDays = (date: string, n: number) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);
export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);

export function addMonths(month: string, n: number) {
  const [y, m] = month.split("-").map((x) => parseInt(x, 10));
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export const monthEnd = (month: string) => {
  const [y, m] = month.split("-").map((x) => parseInt(x, 10));
  return `${month}-${String(new Date(y, m, 0).getDate()).padStart(2, "0")}`;
};

export interface DepRow {
  month: string;
  dep: number;
  acc: number;
  nbv: number;
}

export function schedule(a: Asset): DepRow[] {
  const rows: DepRow[] = [];
  const start = a.purchase.slice(0, 7);
  const stop = a.disposal ? a.disposal.date.slice(0, 7) : null;
  const base = Math.max(0, a.cost - a.residual);
  let acc = 0;
  for (let i = 0; i < a.lifeMonths; i++) {
    const month = addMonths(start, i);
    if (stop && month >= stop) break;
    const bv = a.cost - acc;
    let dep = a.method === "SL" ? base / a.lifeMonths : (bv * 2) / a.lifeMonths;
    dep = Math.min(dep, Math.max(0, base - acc));
    if (i === a.lifeMonths - 1 && a.method === "SL") dep = Math.max(0, base - acc);
    dep = round2(dep);
    acc = round2(acc + dep);
    rows.push({ month, dep, acc, nbv: round2(a.cost - acc) });
  }
  return rows;
}

export const accAt = (a: Asset, month: string) => {
  let acc = 0;
  for (const r of schedule(a)) if (r.month <= month) acc = r.acc;
  return acc;
};

export const nbvAt = (a: Asset, month: string) => round2(a.cost - accAt(a, month));
export const depIn = (a: Asset, month: string) => schedule(a).find((r) => r.month === month)?.dep ?? 0;

export function nextService(a: Asset, list: Maintenance[]) {
  if (a.serviceEvery <= 0 || a.status === "Disposed") return "";
  const dates = list.filter((m) => m.asset === a.id && m.type !== "Corrective").map((m) => m.date).sort();
  return addDays(dates[dates.length - 1] ?? a.purchase, a.serviceEvery);
}

export const custodianOf = (id: string, list: Assignment[]) => list.find((x) => x.asset === id && !x.to)?.staff ?? "";

export function disposalResult(a: Asset) {
  if (!a.disposal) return null;
  const month = addMonths(a.disposal.date.slice(0, 7), -1);
  const acc = accAt(a, month);
  const nbv = round2(a.cost - acc);
  return { acc, nbv, gain: round2(a.disposal.proceeds - nbv) };
}

export function ensureAccounts(accounts: Account[]): Account[] {
  const need: Account[] = [
    { code: "1590", name: "Accumulated Depreciation", type: "Asset", active: true },
    { code: "5200", name: "Depreciation Expense", type: "Expense", active: true },
  ];
  const add = need.filter((n) => !accounts.some((a) => a.code === n.code));
  return add.length ? [...accounts, ...add] : accounts;
}

const FUND_ACC: Record<string, string> = { "Owner capital (opening asset)": "3010", Bank: "1020", Cash: "1010", "Payable (supplier)": "2010" };

export function syncFromAssets(entries: Entry[], assets: Asset[], through: string): Entry[] {
  const out: Entry[] = [];
  const all = () => [...entries, ...out];
  const has = (src: string) => all().some((e) => e.source === src);
  const newId = () => nextEntryId(all().map((e) => e.id));
  const push = (date: string, memo: string, source: string, lines: JLine[]) => out.push({ id: newId(), date, memo, lines, source });
  for (const a of assets) {
    const acq = FUND_ACC[a.funding];
    if (acq && !has(`acq:${a.id}`)) {
      push(a.purchase, `Asset acquired ${a.id} ${a.name}`, `acq:${a.id}`, [
        { account: "1500", debit: a.cost, credit: 0, memo: a.id },
        { account: acq, debit: 0, credit: a.cost, memo: a.id },
      ]);
    }
    const last = a.disposal ? addMonths(a.disposal.date.slice(0, 7), -1) : through;
    for (const r of schedule(a)) {
      if (r.month > last || r.dep <= 0) continue;
      const src = `dep:${a.id}:${r.month}`;
      if (has(src)) continue;
      push(monthEnd(r.month), `Depreciation ${a.id} ${r.month}`, src, [
        { account: "5200", debit: r.dep, credit: 0, memo: a.id },
        { account: "1590", debit: 0, credit: r.dep, memo: a.id },
      ]);
    }
    const res = disposalResult(a);
    if (a.disposal && res && !has(`dispose:${a.id}`)) {
      const lines: JLine[] = [];
      if (a.disposal.proceeds > 0) lines.push({ account: a.disposal.method === "Cash" ? "1010" : "1020", debit: a.disposal.proceeds, credit: 0, memo: a.id });
      if (res.acc > 0) lines.push({ account: "1590", debit: res.acc, credit: 0, memo: a.id });
      if (res.gain < 0) lines.push({ account: "5900", debit: -res.gain, credit: 0, memo: "Loss on disposal" });
      lines.push({ account: "1500", debit: 0, credit: a.cost, memo: a.id });
      if (res.gain > 0) lines.push({ account: "4020", debit: 0, credit: res.gain, memo: "Gain on disposal" });
      push(a.disposal.date, `Asset ${a.disposal.kind.toLowerCase()} ${a.id} ${a.name}`, `dispose:${a.id}`, lines);
    }
  }
  return out;
}

const day = (n: number) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

export const seedAssets = (): Asset[] => [
  { id: "AST-1001", name: "CNC Machine", category: "Machinery", tag: "MCH-001", location: "Factory floor", purchase: day(-400), cost: 600000, residual: 60000, lifeMonths: 120, method: "SL", status: "Active", warranty: day(30), serviceEvery: 90, funding: FUNDING[0], notes: "", disposal: null },
  { id: "AST-1002", name: "Delivery Van", category: "Vehicle", tag: "VAN-01", location: "Garage", purchase: day(-200), cost: 1200000, residual: 200000, lifeMonths: 60, method: "DDB", status: "Active", warranty: day(165), serviceEvery: 365, funding: FUNDING[0], notes: "", disposal: null },
  { id: "AST-1003", name: "Laptop - Finance", category: "IT equipment", tag: "LAP-014", location: "Head office", purchase: day(-30), cost: 90000, residual: 0, lifeMonths: 36, method: "SL", status: "Active", warranty: day(335), serviceEvery: 0, funding: FUNDING[0], notes: "", disposal: null },
];

export const seedMaintenance = (): Maintenance[] => [
  { id: "MT-1001", asset: "AST-1001", type: "Preventive", date: day(-100), cost: 8000, by: "OEM service team", hours: 4, note: "Lubrication and calibration" },
];

export const seedAssignments = (): Assignment[] => [
  { id: "AG-1001", asset: "AST-1002", staff: "S-1002", from: day(-200), to: "", note: "" },
  { id: "AG-1002", asset: "AST-1003", staff: "S-1001", from: day(-30), to: "", note: "" },
];
