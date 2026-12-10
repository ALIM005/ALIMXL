import { seedCustomers } from "../sales/data";
import type { Customer, Invoice, Settings } from "../sales/data";
import { invBalance, invStatus } from "../sales/data";
import type { Supplier } from "../purchase/data";

export const TPL_KEY = "alimxl.comm.templates.v1";
export const MSG_KEY = "alimxl.comm.messages.v1";
export const PREF_KEY = "alimxl.comm.prefs.v1";
export const MAN_KEY = "alimxl.comm.manual.v1";
export const CCFG_KEY = "alimxl.comm.config.v1";

export const CHANNELS = ["SMS", "WhatsApp", "Email"] as const;
export type Channel = (typeof CHANNELS)[number];
export type MsgStatus = "Draft" | "Handed off" | "Delivered" | "Failed" | "Received";
export const CATEGORIES = ["Reminder", "Transactional", "Notice", "Marketing"];

export interface Template {
  id: string;
  name: string;
  category: string;
  body: string;
}

export interface CommMsg {
  id: string;
  channel: Channel;
  direction: "out" | "in";
  contact: string;
  name: string;
  address: string;
  subject: string;
  body: string;
  status: MsgStatus;
  at: string;
  segments: number;
  campaign: string;
}

export interface Pref {
  key: string;
  phone: string;
  email: string;
  optOut: boolean;
}

export interface Manual {
  id: string;
  name: string;
  phone: string;
  email: string;
  note: string;
}

export interface CommConfig {
  countryCode: string;
  quietFrom: string;
  quietTo: string;
  costPerSegment: number;
  signature: string;
}

export interface Contact {
  key: string;
  name: string;
  sub: string;
  kind: "Customer" | "Supplier" | "Other";
  phone: string;
  e164: string;
  email: string;
  optOut: boolean;
}

export const seedConfig = (): CommConfig => ({ countryCode: "880", quietFrom: "21:00", quietTo: "08:00", costPerSegment: 0.35, signature: "" });

export function toE164(raw: string, cc: string) {
  let s = raw.trim();
  if (!s) return "";
  const plus = s.startsWith("+");
  let digits = s.replace(/\D/g, "");
  if (!digits) return "";
  if (!plus) {
    if (digits.startsWith("00")) digits = digits.slice(2);
    else if (digits.startsWith("0")) digits = cc + digits.slice(1);
    else if (!digits.startsWith(cc) && digits.length <= 10) digits = cc + digits;
  }
  s = `+${digits}`;
  return digits.length >= 8 && digits.length <= 15 ? s : "";
}

const GSM_BASIC = "@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !\"#¤%&'()*+,-./0123456789:;<=>?¡ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà";
const GSM_EXT = "^{}\\[~]|€";

export function smsInfo(text: string) {
  if (!text) return { encoding: "GSM-7" as const, length: 0, segments: 0, perSegment: 160 };
  let gsm = 0;
  let unicode = false;
  for (const ch of text) {
    if (GSM_BASIC.includes(ch)) gsm += 1;
    else if (GSM_EXT.includes(ch)) gsm += 2;
    else {
      unicode = true;
      break;
    }
  }
  if (!unicode) return { encoding: "GSM-7" as const, length: gsm, segments: gsm <= 160 ? 1 : Math.ceil(gsm / 153), perSegment: gsm <= 160 ? 160 : 153 };
  const len = text.length;
  return { encoding: "Unicode" as const, length: len, segments: len <= 70 ? 1 : Math.ceil(len / 67), perSegment: len <= 70 ? 70 : 67 };
}

export const VARS = ["name", "company", "invoice", "amount", "due", "currency"];

export function merge(body: string, vars: Record<string, string>) {
  const missing: string[] = [];
  const text = body.replace(/\{(\w+)\}/g, (all, k: string) => {
    const v = vars[k];
    if (v === undefined || v === "") {
      missing.push(k);
      return all;
    }
    return v;
  });
  return { text, missing: Array.from(new Set(missing)) };
}

export function buildContacts(customers: Customer[], suppliers: Supplier[], manual: Manual[], prefs: Pref[], cc: string): Contact[] {
  const make = (key: string, name: string, sub: string, kind: Contact["kind"], phone: string, email: string): Contact => {
    const p = prefs.find((x) => x.key === key);
    const ph = p?.phone || phone;
    return { key, name, sub, kind, phone: ph, e164: toE164(ph, cc), email: p?.email || email, optOut: !!p?.optOut };
  };
  return [
    ...customers.map((c) => make(`cus:${c.id}`, c.name, c.company, "Customer", c.phone, c.email)),
    ...suppliers.map((s) => make(`sup:${s.id}`, s.contact || s.name, s.name, "Supplier", s.phone, s.email)),
    ...manual.map((m) => make(`man:${m.id}`, m.name, m.note, "Other", m.phone, m.email)),
  ];
}

export function contextFor(c: Contact, invoices: Invoice[], settings: Settings, today: string): Record<string, string> {
  const vars: Record<string, string> = { name: c.name, company: settings.company || "", currency: settings.currency };
  if (c.kind === "Customer") {
    const id = c.key.slice(4);
    const open = invoices.filter((i) => i.customer === id && invBalance(i) > 0 && (i.state === "Sent")).sort((a, b) => (a.due < b.due ? -1 : 1));
    const pick = open.find((i) => invStatus(i, today) === "Overdue") ?? open[0];
    if (pick) {
      vars.invoice = pick.id;
      vars.amount = invBalance(pick).toLocaleString("en-US", { maximumFractionDigits: 2 });
      vars.due = pick.due;
    }
  }
  return vars;
}

export function inQuiet(now: string, from: string, to: string) {
  return from <= to ? now >= from && now < to : now >= from || now < to;
}

export function linkFor(channel: Channel, address: string, subject: string, body: string) {
  const text = encodeURIComponent(body);
  if (channel === "SMS") return `sms:${address}?body=${text}`;
  if (channel === "WhatsApp") return `https://wa.me/${address.replace(/\D/g, "")}?text=${text}`;
  return `mailto:${address}?subject=${encodeURIComponent(subject)}&body=${text}`;
}

export const stamp = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export const seedTemplates = (): Template[] => [
  { id: "TPL-1001", name: "Payment reminder (English)", category: "Reminder", body: "Dear {name}, invoice {invoice} of {currency} {amount} was due on {due}. Please arrange payment. Thank you. {company}" },
  { id: "TPL-1002", name: "Payment reminder (Bangla)", category: "Reminder", body: "প্রিয় {name}, {invoice} ইনভয়েসের {currency} {amount} টাকা {due} তারিখে পরিশোধযোগ্য ছিল। অনুগ্রহ করে পরিশোধ করুন। ধন্যবাদ। {company}" },
  { id: "TPL-1003", name: "Invoice ready", category: "Transactional", body: "Hello {name}, your invoice {invoice} for {currency} {amount} is ready and due on {due}. {company}" },
  { id: "TPL-1004", name: "Order request to supplier", category: "Notice", body: "Dear {name}, we would like to place a new order. Please confirm availability and lead time. {company}" },
];

export const seedPrefs = (): Pref[] => [
  { key: "cus:C-1001", phone: "01700000001", email: "", optOut: false },
  { key: "cus:C-1002", phone: "01700000002", email: "", optOut: false },
];

export const seedMessages = (): CommMsg[] => {
  const c = seedCustomers()[0];
  const ago = (h: number) => {
    const d = new Date(Date.now() - h * 3600000);
    const p = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  };
  return [
    { id: "MSG-1001", channel: "SMS", direction: "out", contact: `cus:${c.id}`, name: c.name, address: "+8801700000001", subject: "", body: "Dear Rahim Uddin, your invoice is overdue. Please arrange payment.", status: "Delivered", at: ago(30), segments: 1, campaign: "" },
    { id: "MSG-1002", channel: "SMS", direction: "in", contact: `cus:${c.id}`, name: c.name, address: "+8801700000001", subject: "", body: "Will pay by Sunday.", status: "Received", at: ago(26), segments: 1, campaign: "" },
  ];
};

export const seedManual = (): Manual[] => [];
