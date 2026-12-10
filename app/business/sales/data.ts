export const CUS_KEY = "alimxl.sales.customers.v1";
export const QT_KEY = "alimxl.sales.quotes.v1";
export const INV_KEY = "alimxl.sales.invoices.v1";
export const SET_KEY = "alimxl.sales.settings.v1";

export interface Settings {
  currency: string;
  taxRate: number;
  termsDays: number;
  company: string;
  address: string;
  taxNo: string;
}

export interface Customer {
  id: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  address: string;
  taxNo: string;
}

export interface Line {
  desc: string;
  qty: number;
  price: number;
}

export interface Payment {
  date: string;
  amount: number;
  method: string;
}

export interface Invoice {
  id: string;
  customer: string;
  issued: string;
  due: string;
  lines: Line[];
  discount: number;
  taxRate: number;
  state: "Draft" | "Sent" | "Void";
  payments: Payment[];
  notes: string;
  quote?: string;
}

export interface Quote {
  id: string;
  customer: string;
  issued: string;
  valid: string;
  lines: Line[];
  discount: number;
  taxRate: number;
  state: "Draft" | "Sent" | "Accepted" | "Rejected";
  notes: string;
  invoice?: string;
}

export type InvStatus = "Draft" | "Sent" | "Partial" | "Paid" | "Overdue" | "Void";

export const CURRENCIES = ["BDT", "SAR", "AED", "USD", "EUR", "GBP", "INR"];
export const METHODS = ["Cash", "Bank transfer", "Card", "Mobile wallet", "Cheque"];

export const seedSettings = (): Settings => ({ currency: "BDT", taxRate: 0, termsDays: 15, company: "", address: "", taxNo: "" });

const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export const seedCustomers = (): Customer[] => [
  { id: "C-1001", name: "Rahim Uddin", company: "Rahim Traders", email: "rahim@example.com", phone: "", address: "Dhaka", taxNo: "" },
  { id: "C-1002", name: "Nadia Karim", company: "Green Valley Ltd", email: "nadia@example.com", phone: "", address: "Chattogram", taxNo: "" },
  { id: "C-1003", name: "Omar Faruk", company: "Nova Supplies", email: "omar@example.com", phone: "", address: "Sylhet", taxNo: "" },
];

export const seedInvoices = (): Invoice[] => [
  {
    id: `INV-${new Date().getFullYear()}-0001`, customer: "C-1001", issued: day(-40), due: day(-25),
    lines: [{ desc: "Industrial Motor", qty: 4, price: 12500 }], discount: 0, taxRate: 0, state: "Sent",
    payments: [{ date: day(-20), amount: 20000, method: "Bank transfer" }], notes: "",
  },
  {
    id: `INV-${new Date().getFullYear()}-0002`, customer: "C-1002", issued: day(-10), due: day(5),
    lines: [{ desc: "Hydraulic Valve", qty: 10, price: 3200 }], discount: 500, taxRate: 0, state: "Sent", payments: [], notes: "",
  },
  {
    id: `INV-${new Date().getFullYear()}-0003`, customer: "C-1003", issued: day(-3), due: day(12),
    lines: [{ desc: "CNC Component", qty: 25, price: 840 }], discount: 0, taxRate: 0, state: "Draft", payments: [], notes: "",
  },
];

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function totals(lines: Line[], discount: number, taxRate: number) {
  const subtotal = round2(lines.reduce((s, l) => s + l.qty * l.price, 0));
  const disc = Math.max(0, Math.min(round2(discount), subtotal));
  const tax = round2(((subtotal - disc) * taxRate) / 100);
  return { subtotal, discount: disc, tax, total: round2(subtotal - disc + tax) };
}

export const invTotal = (i: Invoice) => totals(i.lines, i.discount, i.taxRate).total;
export const invPaid = (i: Invoice) => round2(i.payments.reduce((s, p) => s + p.amount, 0));
export const invBalance = (i: Invoice) => round2(invTotal(i) - invPaid(i));

export function invStatus(i: Invoice, today: string): InvStatus {
  if (i.state === "Void") return "Void";
  if (i.state === "Draft") return "Draft";
  if (invBalance(i) <= 0) return "Paid";
  if (i.due < today) return "Overdue";
  if (invPaid(i) > 0) return "Partial";
  return "Sent";
}

export const daysBetween = (from: string, to: string) =>
  Math.floor((new Date(to).getTime() - new Date(from).getTime()) / 86400000);

export const addDays = (date: string, n: number) =>
  new Date(new Date(date).getTime() + n * 86400000).toISOString().slice(0, 10);

export function nextNo(prefix: string, existing: string[]) {
  const year = new Date().getFullYear();
  const head = `${prefix}-${year}-`;
  let max = 0;
  for (const id of existing) {
    if (id.startsWith(head)) {
      const n = parseInt(id.slice(head.length), 10);
      if (!Number.isNaN(n) && n > max) max = n;
    }
  }
  return `${head}${String(max + 1).padStart(4, "0")}`;
}

export function money(currency: string, n: number) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(n);
  } catch {
    return `${currency} ${n.toFixed(2)}`;
  }
}
