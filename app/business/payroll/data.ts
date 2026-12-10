import { dayInfo } from "../attendance/data";
import type { Rec, Shift, Staff } from "../attendance/data";
import { nextEntryId, round2 } from "../accounting/data";
import type { Entry, JLine } from "../accounting/data";

export const CFG_KEY = "alimxl.payroll.config.v1";
export const PROFILE_KEY = "alimxl.payroll.profiles.v1";
export const ADV_KEY = "alimxl.payroll.advances.v1";
export const RUN_KEY = "alimxl.payroll.runs.v1";

export interface Slab {
  upTo: number | null;
  rate: number;
}

export interface PayConfig {
  daysInMonth: number;
  hoursPerMonth: number;
  lateToDay: number;
  pfEmployee: number;
  pfEmployer: number;
  slabs: Slab[];
}

export interface Allowance {
  name: string;
  amount: number;
}

export interface Profile {
  staff: string;
  basic: number;
  allowances: Allowance[];
  otMultiplier: number;
  pf: boolean;
  taxable: boolean;
  start: string;
}

export interface Advance {
  id: string;
  staff: string;
  date: string;
  amount: number;
  installment: number;
  recovered: number;
  note: string;
}

export interface PayLine {
  staff: string;
  name: string;
  basic: number;
  allowances: number;
  overtime: number;
  bonus: number;
  earnings: number;
  attDed: number;
  pfEmp: number;
  tax: number;
  advance: number;
  other: number;
  net: number;
  erPF: number;
  present: number;
  late: number;
  half: number;
  absent: number;
  leave: number;
  otHours: number;
}

export interface Run {
  id: string;
  month: string;
  status: "Draft" | "Approved" | "Paid";
  lines: PayLine[];
  advRec: Record<string, number>;
  paidDate: string;
  paidMethod: string;
}

export const seedConfig = (): PayConfig => ({
  daysInMonth: 30,
  hoursPerMonth: 208,
  lateToDay: 3,
  pfEmployee: 5,
  pfEmployer: 5,
  slabs: [
    { upTo: 350000, rate: 0 },
    { upTo: 450000, rate: 5 },
    { upTo: 750000, rate: 10 },
    { upTo: 1150000, rate: 15 },
    { upTo: 1650000, rate: 20 },
    { upTo: null, rate: 25 },
  ],
});

export function annualTax(income: number, slabs: Slab[]) {
  let rest = Math.max(0, income);
  let prev = 0;
  let tax = 0;
  for (const s of slabs) {
    const width = s.upTo === null ? rest : Math.max(0, Math.min(rest, s.upTo - prev));
    tax += (width * s.rate) / 100;
    rest -= width;
    if (s.upTo !== null) prev = s.upTo;
    if (rest <= 0) break;
  }
  return round2(tax);
}

export interface Attend {
  present: number;
  late: number;
  half: number;
  absent: number;
  leave: number;
  otMin: number;
}

export function attendanceFor(staff: Staff, month: string, shifts: Shift[], recs: Rec[], today: string): Attend {
  const [y, mo] = month.split("-").map((x) => parseInt(x, 10));
  const days = new Date(y, mo, 0).getDate();
  const shift = shifts.find((s) => s.id === staff.shift);
  const out: Attend = { present: 0, late: 0, half: 0, absent: 0, leave: 0, otMin: 0 };
  for (let d = 1; d <= days; d++) {
    const date = `${month}-${String(d).padStart(2, "0")}`;
    if (date > today || date < staff.since) continue;
    const info = dayInfo(shift, recs.find((r) => r.staff === staff.id && r.date === date), date, today);
    if (info.status === "Present") out.present++;
    else if (info.status === "Late") { out.present++; out.late++; }
    else if (info.status === "Half day") { out.present++; out.half++; }
    else if (info.status === "Absent") out.absent++;
    else if (info.status === "Leave") out.leave++;
    out.otMin += info.overtime;
  }
  return out;
}

export function computeLine(
  p: Profile,
  name: string,
  month: string,
  cfg: PayConfig,
  att: Attend,
  advances: Advance[],
  manual: { bonus: number; other: number },
): PayLine {
  const fixed = round2(p.allowances.reduce((s, a) => s + a.amount, 0));
  const [y, mo] = month.split("-").map((x) => parseInt(x, 10));
  const calDays = new Date(y, mo, 0).getDate();
  let factor = 1;
  if (p.start && p.start.slice(0, 7) === month) factor = Math.min(1, Math.max(0, (calDays - parseInt(p.start.slice(8, 10), 10) + 1) / calDays));
  else if (p.start && p.start.slice(0, 7) > month) factor = 0;
  const basic = round2(p.basic * factor);
  const allowances = round2(fixed * factor);
  const dailyRate = (p.basic + fixed) / cfg.daysInMonth;
  const otRate = (p.basic / cfg.hoursPerMonth) * p.otMultiplier;
  const otHours = round2(att.otMin / 60);
  const overtime = round2(otHours * otRate);
  const bonus = round2(manual.bonus);
  const earnings = round2(basic + allowances + overtime + bonus);
  const lateDays = cfg.lateToDay > 0 ? Math.floor(att.late / cfg.lateToDay) : 0;
  const attDed = Math.min(earnings, round2((att.absent + att.half * 0.5 + lateDays) * dailyRate * factor));
  const pfEmp = p.pf ? round2(((basic * cfg.pfEmployee) / 100)) : 0;
  const erPF = p.pf ? round2(((basic * cfg.pfEmployer) / 100)) : 0;
  const taxable = Math.max(0, earnings - attDed - pfEmp);
  const tax = p.taxable ? round2(annualTax(taxable * 12, cfg.slabs) / 12) : 0;
  const other = round2(manual.other);
  const before = round2(earnings - attDed - pfEmp - tax - other);
  let due = 0;
  for (const a of advances) if (a.staff === p.staff) due += Math.min(a.installment, round2(a.amount - a.recovered));
  const advance = Math.min(Math.max(0, before), round2(due));
  return {
    staff: p.staff, name, basic, allowances, overtime, bonus, earnings, attDed, pfEmp, tax, advance, other,
    net: round2(before - advance), erPF, present: att.present, late: att.late, half: att.half, absent: att.absent, leave: att.leave, otHours,
  };
}

export const runTotals = (r: Run) => ({
  earnings: round2(r.lines.reduce((s, l) => s + l.earnings, 0)),
  net: round2(r.lines.reduce((s, l) => s + l.net, 0)),
  tax: round2(r.lines.reduce((s, l) => s + l.tax, 0)),
  attDed: round2(r.lines.reduce((s, l) => s + l.attDed, 0)),
  pf: round2(r.lines.reduce((s, l) => s + l.pfEmp + l.erPF, 0)),
  cost: round2(r.lines.reduce((s, l) => s + l.earnings - l.attDed + l.erPF, 0)),
});

export function nextRunId(month: string) {
  return `PR-${month}`;
}

export function syncFromPayroll(entries: Entry[], runs: Run[], advances: Advance[]): Entry[] {
  const out: Entry[] = [];
  const all = () => [...entries, ...out];
  const has = (src: string) => all().some((e) => e.source === src);
  const newId = () => nextEntryId(all().map((e) => e.id));
  for (const r of runs) {
    if (r.status === "Draft") continue;
    const t = runTotals(r);
    const src = `payrun:${r.id}`;
    if (!has(src)) {
      const tax = t.tax;
      const adv = round2(r.lines.reduce((s, l) => s + l.advance, 0));
      const other = round2(r.lines.reduce((s, l) => s + l.other, 0));
      const pfEmp = round2(r.lines.reduce((s, l) => s + l.pfEmp, 0));
      const erPF = round2(r.lines.reduce((s, l) => s + l.erPF, 0));
      const lines: JLine[] = [{ account: "5100", debit: t.cost, credit: 0, memo: `Payroll ${r.month}` }];
      lines.push({ account: "2200", debit: 0, credit: round2(t.net + pfEmp + erPF), memo: "Net pay and provident fund" });
      if (tax > 0) lines.push({ account: "2100", debit: 0, credit: tax, memo: "Income tax withheld" });
      if (adv > 0) lines.push({ account: "1300", debit: 0, credit: adv, memo: "Advance recovered" });
      if (other > 0) lines.push({ account: "4020", debit: 0, credit: other, memo: "Other deductions" });
      out.push({ id: newId(), date: `${r.month}-28`, memo: `Payroll ${r.month}`, lines, source: src });
    }
    if (r.status === "Paid" && !has(`paypay:${r.id}`)) {
      out.push({
        id: newId(), date: r.paidDate, memo: `Salaries paid ${r.month}`, source: `paypay:${r.id}`,
        lines: [
          { account: "2200", debit: t.net, credit: 0, memo: r.id },
          { account: r.paidMethod === "Cash" ? "1010" : "1020", debit: 0, credit: t.net, memo: r.id },
        ],
      });
    }
  }
  for (const a of advances) {
    const src = `adv:${a.id}`;
    if (has(src)) continue;
    out.push({
      id: newId(), date: a.date, memo: `Advance paid to staff ${a.staff}`, source: src,
      lines: [{ account: "1300", debit: a.amount, credit: 0, memo: a.id }, { account: "1010", debit: 0, credit: a.amount, memo: a.id }],
    });
  }
  return out;
}

const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export const seedProfiles = (): Profile[] => [
  { staff: "S-1001", basic: 40000, allowances: [{ name: "House rent", amount: 8000 }, { name: "Transport", amount: 2000 }], otMultiplier: 2, pf: true, taxable: true, start: "" },
  { staff: "S-1002", basic: 30000, allowances: [{ name: "House rent", amount: 6000 }], otMultiplier: 2, pf: true, taxable: false, start: "" },
  { staff: "S-1003", basic: 22000, allowances: [{ name: "Transport", amount: 1500 }], otMultiplier: 2, pf: false, taxable: false, start: "" },
];

export const seedAdvances = (): Advance[] => [
  { id: "ADV-1001", staff: "S-1003", date: day(-20), amount: 6000, installment: 2000, recovered: 0, note: "Medical" },
];
