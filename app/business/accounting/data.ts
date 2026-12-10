import { totals } from "../sales/data";
import type { Invoice } from "../sales/data";

export const ACC_KEY = "alimxl.acc.accounts.v1";
export const ENTRY_KEY = "alimxl.acc.entries.v1";

export type AccType = "Asset" | "Liability" | "Equity" | "Income" | "Expense";

export const TYPES: AccType[] = ["Asset", "Liability", "Equity", "Income", "Expense"];

export interface Account {
  code: string;
  name: string;
  type: AccType;
  active: boolean;
}

export interface JLine {
  account: string;
  debit: number;
  credit: number;
  memo: string;
}

export interface Entry {
  id: string;
  date: string;
  memo: string;
  lines: JLine[];
  source?: string;
  reversalOf?: string;
  reversedBy?: string;
}

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export const CASH = "1010";
export const BANK = "1020";
export const AR = "1100";
export const TAX_PAYABLE = "2100";
export const SALES = "4010";

export const isDebitSide = (t: AccType) => t === "Asset" || t === "Expense";

export function sideBalance(t: AccType, debit: number, credit: number) {
  return round2(isDebitSide(t) ? debit - credit : credit - debit);
}

export function balances(entries: Entry[], from = "0000-01-01", to = "9999-12-31") {
  const map = new Map<string, { debit: number; credit: number }>();
  for (const e of entries) {
    if (e.date < from || e.date > to) continue;
    for (const l of e.lines) {
      const v = map.get(l.account) ?? { debit: 0, credit: 0 };
      v.debit += l.debit;
      v.credit += l.credit;
      map.set(l.account, v);
    }
  }
  return map;
}

export function lineTotals(lines: Pick<JLine, "debit" | "credit">[]) {
  const debit = round2(lines.reduce((s, l) => s + l.debit, 0));
  const credit = round2(lines.reduce((s, l) => s + l.credit, 0));
  return { debit, credit, diff: round2(debit - credit) };
}

export function nextEntryId(existing: string[]) {
  const year = new Date().getFullYear();
  let max = 0;
  for (const id of existing) {
    const p = id.split("-");
    if (p[0] === "JE" && p[1] === String(year)) max = Math.max(max, parseInt(p[2] ?? "0", 10) || 0);
  }
  return `JE-${year}-${String(max + 1).padStart(4, "0")}`;
}

export function reversalOf(orig: Entry, id: string, date: string): Entry {
  return {
    id,
    date,
    memo: `Reversal of ${orig.id}: ${orig.memo}`,
    lines: orig.lines.map((l) => ({ account: l.account, debit: l.credit, credit: l.debit, memo: l.memo })),
    reversalOf: orig.id,
  };
}

export function syncFromSales(entries: Entry[], invoices: Invoice[], today: string): { created: Entry[]; marks: Record<string, string> } {
  const out: Entry[] = [];
  const marks: Record<string, string> = {};
  const all = () => [...entries, ...out];
  const has = (src: string) => all().some((e) => e.source === src);
  const newId = () => nextEntryId(all().map((e) => e.id));
  for (const inv of invoices) {
    if (inv.state === "Draft") continue;
    const t = totals(inv.lines, inv.discount, inv.taxRate);
    const src = `inv:${inv.id}`;
    if (!has(src) && inv.state === "Sent") {
      const net = round2(t.total - t.tax);
      const lines: JLine[] = [
        { account: AR, debit: t.total, credit: 0, memo: inv.id },
        { account: SALES, debit: 0, credit: net, memo: inv.id },
      ];
      if (t.tax > 0) lines.push({ account: TAX_PAYABLE, debit: 0, credit: t.tax, memo: inv.id });
      out.push({ id: newId(), date: inv.issued, memo: `Sales invoice ${inv.id}`, lines, source: src });
    }
    if (inv.state === "Sent") {
      inv.payments.forEach((p, i) => {
        const psrc = `pay:${inv.id}:${i}`;
        if (has(psrc) || !(p.amount > 0)) return;
        out.push({
          id: newId(), date: p.date, memo: `Payment received for ${inv.id}`, source: psrc,
          lines: [
            { account: p.method === "Cash" ? CASH : BANK, debit: p.amount, credit: 0, memo: inv.id },
            { account: AR, debit: 0, credit: p.amount, memo: inv.id },
          ],
        });
      });
    }
    if (inv.state === "Void") {
      const orig = all().find((e) => e.source === src);
      if (orig && !orig.reversedBy && !has(`void:${inv.id}`)) {
        const rev = { ...reversalOf(orig, newId(), today), source: `void:${inv.id}` };
        out.push(rev);
        marks[orig.id] = rev.id;
      }
    }
  }
  return { created: out.map((e) => (marks[e.id] ? { ...e, reversedBy: marks[e.id] } : e)), marks };
}

const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export const seedAccounts = (): Account[] => {
  const a = (code: string, name: string, type: AccType): Account => ({ code, name, type, active: true });
  return [
    a("1010", "Cash in Hand", "Asset"), a("1020", "Bank & Mobile Wallet", "Asset"), a("1100", "Accounts Receivable", "Asset"),
    a("1200", "Inventory", "Asset"), a("1500", "Fixed Assets", "Asset"),
    a("2010", "Accounts Payable", "Liability"), a("2100", "Tax / VAT Payable", "Liability"), a("2200", "Salaries Payable", "Liability"), a("2500", "Loans Payable", "Liability"),
    a("3010", "Owner's Capital", "Equity"), a("3020", "Owner's Drawings", "Equity"), a("3100", "Retained Earnings (opening)", "Equity"),
    a("4010", "Sales Revenue", "Income"), a("4020", "Other Income", "Income"),
    a("5010", "Cost of Goods Sold", "Expense"), a("5100", "Salaries & Wages", "Expense"), a("5110", "Rent", "Expense"), a("5120", "Utilities", "Expense"),
    a("5130", "Transport & Delivery", "Expense"), a("5140", "Marketing", "Expense"), a("5150", "Office Supplies", "Expense"), a("5900", "Other Expenses", "Expense"),
  ];
};

export const seedEntries = (): Entry[] => {
  const y = new Date().getFullYear();
  const l = (account: string, debit: number, credit: number): JLine => ({ account, debit, credit, memo: "" });
  return [
    { id: `JE-${y}-0001`, date: day(-60), memo: "Opening capital", lines: [l(BANK, 400000, 0), l(CASH, 100000, 0), l("3010", 0, 500000)] },
    { id: `JE-${y}-0002`, date: day(-10), memo: "Office rent", lines: [l("5110", 25000, 0), l(BANK, 0, 25000)] },
    { id: `JE-${y}-0003`, date: day(-5), memo: "Electricity bill", lines: [l("5120", 3200, 0), l(CASH, 0, 3200)] },
  ];
};
