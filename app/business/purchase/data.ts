import { totals } from "../sales/data";
import type { Line, Payment } from "../sales/data";
import { nextEntryId, reversalOf, round2 } from "../accounting/data";
import type { Entry, JLine } from "../accounting/data";

export const SUP_KEY = "alimxl.purchase.suppliers.v1";
export const PO_KEY = "alimxl.purchase.orders.v1";
export const BILL_KEY = "alimxl.purchase.bills.v1";

export const AP = "2010";
export const TAX_ACCOUNT = "2100";
export const CASH = "1010";
export const BANK = "1020";

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string;
  address: string;
  taxNo: string;
  terms: number;
}

export interface POLine {
  desc: string;
  qty: number;
  price: number;
  material: string;
  received: number;
  billed: number;
}

export interface PO {
  id: string;
  supplier: string;
  date: string;
  expected: string;
  lines: POLine[];
  taxRate: number;
  status: "Draft" | "Sent" | "Cancelled";
  notes: string;
}

export interface Bill {
  id: string;
  supplier: string;
  ref: string;
  po: string;
  issued: string;
  due: string;
  lines: Line[];
  discount: number;
  taxRate: number;
  state: "Draft" | "Open" | "Void";
  payments: Payment[];
  account: string;
  notes: string;
}

export type PoStage = "Draft" | "Sent" | "Partial" | "Received" | "Cancelled";
export type BillStatus = "Draft" | "Open" | "Partial" | "Paid" | "Overdue" | "Void";

export const addDays = (date: string, n: number) => {
  const d = new Date(`${date}T00:00:00`);
  d.setDate(d.getDate() + n);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export function nextDoc(prefix: string, existing: string[]) {
  const year = new Date().getFullYear();
  let max = 0;
  for (const id of existing) {
    const p = id.split("-");
    if (p[0] === prefix && p[1] === String(year)) max = Math.max(max, parseInt(p[2] ?? "0", 10) || 0);
  }
  return `${prefix}-${year}-${String(max + 1).padStart(4, "0")}`;
}

export const poTotals = (po: Pick<PO, "lines" | "taxRate">) =>
  totals(po.lines.map((l) => ({ desc: l.desc, qty: l.qty, price: l.price })), 0, po.taxRate);

export function poStage(po: PO): PoStage {
  if (po.status !== "Sent") return po.status;
  const got = po.lines.reduce((s, l) => s + l.received, 0);
  if (got <= 0) return "Sent";
  return po.lines.every((l) => l.received >= l.qty) ? "Received" : "Partial";
}

export const billTotal = (b: Bill) => totals(b.lines, b.discount, b.taxRate).total;
export const billPaid = (b: Bill) => round2(b.payments.reduce((s, p) => s + p.amount, 0));
export const billBalance = (b: Bill) => round2(billTotal(b) - billPaid(b));

export function billStatus(b: Bill, today: string): BillStatus {
  if (b.state !== "Open") return b.state;
  if (billBalance(b) <= 0) return "Paid";
  if (b.due < today) return "Overdue";
  return billPaid(b) > 0 ? "Partial" : "Open";
}

export function syncFromPurchases(entries: Entry[], bills: Bill[], today: string): { created: Entry[]; marks: Record<string, string> } {
  const out: Entry[] = [];
  const marks: Record<string, string> = {};
  const all = () => [...entries, ...out];
  const has = (src: string) => all().some((e) => e.source === src);
  const newId = () => nextEntryId(all().map((e) => e.id));
  for (const b of bills) {
    if (b.state === "Draft") continue;
    const src = `bill:${b.id}`;
    const t = totals(b.lines, b.discount, b.taxRate);
    if (b.state === "Open") {
      if (!has(src)) {
        const lines: JLine[] = [{ account: b.account, debit: round2(t.total - t.tax), credit: 0, memo: b.ref || b.id }];
        if (t.tax > 0) lines.push({ account: TAX_ACCOUNT, debit: t.tax, credit: 0, memo: "Input tax" });
        lines.push({ account: AP, debit: 0, credit: t.total, memo: b.ref || b.id });
        out.push({ id: newId(), date: b.issued, memo: `Purchase bill ${b.id}`, lines, source: src });
      }
      b.payments.forEach((p, i) => {
        const psrc = `bpay:${b.id}:${i}`;
        if (has(psrc) || !(p.amount > 0)) return;
        out.push({
          id: newId(), date: p.date, memo: `Payment made for ${b.id}`, source: psrc,
          lines: [
            { account: AP, debit: p.amount, credit: 0, memo: b.id },
            { account: p.method === "Cash" ? CASH : BANK, debit: 0, credit: p.amount, memo: b.id },
          ],
        });
      });
    }
    if (b.state === "Void") {
      const orig = all().find((e) => e.source === src);
      if (orig && !orig.reversedBy && !has(`bvoid:${b.id}`)) {
        const rev = { ...reversalOf(orig, newId(), today), source: `bvoid:${b.id}` };
        out.push(rev);
        marks[orig.id] = rev.id;
      }
    }
  }
  return { created: out.map((e) => (marks[e.id] ? { ...e, reversedBy: marks[e.id] } : e)), marks };
}

const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export const seedSuppliers = (): Supplier[] => [
  { id: "SUP-1001", name: "Global Steel Ltd", contact: "Imran Khan", email: "sales@globalsteel.example", phone: "", address: "Chattogram", taxNo: "", terms: 30 },
  { id: "SUP-1002", name: "MetalWorks Inc", contact: "Sara Ahmed", email: "orders@metalworks.example", phone: "", address: "Dhaka", taxNo: "", terms: 15 },
  { id: "SUP-1003", name: "FastenCorp", contact: "Jamal Uddin", email: "info@fastencorp.example", phone: "", address: "Gazipur", taxNo: "", terms: 7 },
];

export const seedOrders = (): PO[] => {
  const y = new Date().getFullYear();
  return [
    {
      id: `PO-${y}-0001`, supplier: "SUP-1002", date: day(-5), expected: day(2), taxRate: 0, status: "Sent", notes: "",
      lines: [{ desc: "Aluminium Coils", qty: 100, price: 28, material: "RM-1002", received: 0, billed: 0 }],
    },
    {
      id: `PO-${y}-0002`, supplier: "SUP-1003", date: day(-1), expected: day(5), taxRate: 0, status: "Draft", notes: "",
      lines: [{ desc: "Industrial Bolts", qty: 200, price: 6.5, material: "RM-1003", received: 0, billed: 0 }],
    },
  ];
};

export const seedBills = (): Bill[] => {
  const y = new Date().getFullYear();
  return [
    {
      id: `BILL-${y}-0001`, supplier: "SUP-1001", ref: "GS-7781", po: "", issued: day(-40), due: day(-10),
      lines: [{ desc: "Steel Sheets", qty: 20000, price: 1.2 }], discount: 0, taxRate: 0, state: "Open", payments: [], account: "1200", notes: "",
    },
    {
      id: `BILL-${y}-0002`, supplier: "SUP-1002", ref: "MW-2209", po: "", issued: day(-3), due: day(12),
      lines: [{ desc: "Aluminium Coils", qty: 150, price: 28 }], discount: 0, taxRate: 0, state: "Open", payments: [], account: "1200", notes: "",
    },
  ];
};
