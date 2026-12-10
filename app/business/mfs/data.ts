export const TX_KEY = "alimxl.mfs.transactions.v1";
export const WAL_KEY = "alimxl.mfs.wallets.v1";
export const CLOSE_KEY = "alimxl.mfs.closes.v1";
export const CFG_KEY = "alimxl.mfs.config.v1";

export const PROVIDERS = ["bKash", "Nagad", "Rocket"] as const;
export type Provider = (typeof PROVIDERS)[number];

export const CUSTOMER_TYPES = ["Cash In", "Cash Out", "Send Money", "Mobile Recharge", "Bill Payment"] as const;
export const FLOAT_TYPES = ["Float Top-up", "Float to Bank"] as const;
export const TX_TYPES = [...CUSTOMER_TYPES, ...FLOAT_TYPES] as const;
export type TxType = (typeof TX_TYPES)[number];

export interface Tx {
  id: string;
  date: string;
  time: string;
  provider: Provider;
  type: TxType;
  amount: number;
  fee: number;
  commission: number;
  customer: string;
  phone: string;
  trxId: string;
  source: "Cash" | "Bank";
  note: string;
  voided: boolean;
  voidReason: string;
}

export interface Wallet {
  provider: Provider;
  number: string;
  opening: number;
  active: boolean;
}

export interface CloseRec {
  date: string;
  cashExpected: number;
  cashActual: number;
  floats: Record<string, { expected: number; actual: number }>;
  entry: string;
  note: string;
}

export interface MfsCfg {
  openingCash: number;
  largeLimit: number;
  lowFloat: number;
  rates: Record<string, Record<string, number>>;
}

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export const todayStr = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export const timeStr = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${p(d.getHours())}:${p(d.getMinutes())}`;
};

export const dayShift = (n: number) => {
  const d = new Date(Date.now() + n * 86400000);
  const p = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

export function nextTxId(ids: string[]) {
  const y = new Date().getFullYear();
  let max = 0;
  for (const id of ids) {
    const p = id.split("-");
    if (p[0] === "MF" && p[1] === String(y)) max = Math.max(max, parseInt(p[2] ?? "0", 10) || 0);
  }
  return `MF-${y}-${String(max + 1).padStart(4, "0")}`;
}

export const isCustomerType = (t: TxType) => (CUSTOMER_TYPES as readonly string[]).includes(t);

export function effects(t: Tx) {
  if (t.voided) return { cash: 0, float: 0, bank: 0, income: 0 };
  const a = t.amount;
  if (t.type === "Float Top-up") return { cash: t.source === "Cash" ? -a : 0, float: a, bank: t.source === "Bank" ? -a : 0, income: 0 };
  if (t.type === "Float to Bank") return { cash: 0, float: -a, bank: a, income: 0 };
  const principal = t.type === "Cash Out" ? { cash: -a, float: a } : { cash: a, float: -a };
  return { cash: round2(principal.cash + t.fee), float: round2(principal.float + t.commission), bank: 0, income: round2(t.fee + t.commission) };
}

export function lastClose(closes: CloseRec[], upTo = "9999-12-31") {
  return [...closes].filter((c) => c.date <= upTo).sort((a, b) => (a.date < b.date ? -1 : 1)).pop() ?? null;
}

export function position(txs: Tx[], wallets: Wallet[], closes: CloseRec[], cfg: MfsCfg, upTo = "9999-12-31") {
  const base = lastClose(closes, upTo);
  let cash = base ? base.cashActual : cfg.openingCash;
  const floats: Record<string, number> = {};
  for (const w of wallets) floats[w.provider] = base && base.floats[w.provider] ? base.floats[w.provider].actual : base && !w.active ? 0 : w.opening;
  for (const t of txs) {
    if (t.voided || t.date > upTo || (base && t.date <= base.date)) continue;
    const e = effects(t);
    cash += e.cash;
    floats[t.provider] = (floats[t.provider] ?? 0) + e.float;
  }
  const out: Record<string, number> = {};
  for (const k of Object.keys(floats)) out[k] = round2(floats[k]);
  return { cash: round2(cash), floats: out, base };
}

export function commissionFor(cfg: MfsCfg, provider: string, type: string, amount: number) {
  const rate = cfg.rates[provider]?.[type] ?? 0;
  return round2((amount * rate) / 100);
}

export const seedConfig = (): MfsCfg => {
  const rates: Record<string, Record<string, number>> = {};
  for (const p of PROVIDERS) {
    rates[p] = {};
    for (const t of CUSTOMER_TYPES) rates[p][t] = 0.5;
  }
  return { openingCash: 50000, largeLimit: 50000, lowFloat: 10000, rates };
};

export const seedWallets = (): Wallet[] => [
  { provider: "bKash", number: "01700000010", opening: 80000, active: true },
  { provider: "Nagad", number: "01700000011", opening: 40000, active: true },
  { provider: "Rocket", number: "01700000012", opening: 20000, active: true },
];

export const seedTxs = (): Tx[] => {
  const y = new Date().getFullYear();
  const mk = (n: number, date: string, time: string, provider: Provider, type: TxType, amount: number, fee: number, commission: number, trxId: string, source: "Cash" | "Bank" = "Cash"): Tx => ({
    id: `MF-${y}-${String(n).padStart(4, "0")}`, date, time, provider, type, amount, fee, commission, customer: "", phone: "", trxId, source, note: "", voided: false, voidReason: "",
  });
  return [
    mk(1, dayShift(-1), "10:15", "bKash", "Cash In", 5000, 0, 25, "SAMPLE0001"),
    mk(2, dayShift(-1), "15:40", "Nagad", "Cash Out", 3000, 0, 15, "SAMPLE0002"),
    mk(3, todayStr(), "09:30", "bKash", "Cash Out", 10000, 0, 50, "SAMPLE0003"),
    mk(4, todayStr(), "11:05", "bKash", "Send Money", 2000, 20, 10, "SAMPLE0004"),
    mk(5, todayStr(), "12:00", "bKash", "Float Top-up", 20000, 0, 0, "", "Cash"),
  ];
};
