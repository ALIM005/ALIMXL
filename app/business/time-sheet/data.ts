import type { Task, Project, TimeEntry } from "../projects/data";

export const TS_KEY = "alimxl.timesheet.sheets.v1";
export const TSCFG_KEY = "alimxl.timesheet.config.v1";

export const CODES = ["Admin", "Meeting", "Training", "Support", "Paid leave", "Holiday"];
export type SheetStatus = "Draft" | "Submitted" | "Approved" | "Rejected";

export interface TsConfig {
  weekStart: number;
  regularWeek: number;
  maxDaily: number;
}

export interface Row {
  ref: string;
  hours: number[];
}

export interface Sheet {
  id: string;
  staff: string;
  week: string;
  rows: Row[];
  status: SheetStatus;
  submittedAt: string;
  decidedAt: string;
  note: string;
}

export const seedConfig = (): TsConfig => ({ weekStart: 1, regularWeek: 40, maxDaily: 16 });

const DAY = 86400000;
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
export const parseDate = (s: string) => new Date(`${s}T00:00:00`);
export const addDays = (s: string, n: number) => {
  const d = parseDate(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};

export function weekStartOf(date: string, weekStart: number) {
  const d = parseDate(date);
  const diff = (d.getDay() - weekStart + 7) % 7;
  d.setDate(d.getDate() - diff);
  return iso(d);
}

export function weekDates(week: string) {
  const out: string[] = [];
  const d = parseDate(week);
  for (let i = 0; i < 7; i++) {
    out.push(iso(d));
    d.setDate(d.getDate() + 1);
  }
  return out;
}

export const sheetId = (staff: string, week: string) => `${staff}@${week}`;
export const isLeave = (ref: string) => ref === "code:Paid leave" || ref === "code:Holiday";
export const r2 = (n: number) => Math.round(n * 100) / 100;

export function totals(rows: Row[], cfg: TsConfig) {
  const days = [0, 0, 0, 0, 0, 0, 0];
  let leave = 0;
  for (const r of rows) {
    r.hours.forEach((h, i) => {
      days[i] += h;
      if (isLeave(r.ref)) leave += h;
    });
  }
  const total = r2(days.reduce((a, b) => a + b, 0));
  const worked = r2(total - leave);
  return { days: days.map(r2), total, leave: r2(leave), worked, regular: r2(Math.min(worked, cfg.regularWeek)), overtime: r2(Math.max(0, worked - cfg.regularWeek)) };
}

export function refLabel(ref: string, tasks: Task[], projects: Project[]) {
  if (ref.startsWith("code:")) return { title: ref.slice(5), sub: "Non-project time" };
  const t = tasks.find((x) => x.id === ref.slice(5));
  const p = projects.find((x) => x.id === t?.project);
  return { title: t?.title ?? ref.slice(5), sub: p?.name ?? "Deleted task" };
}

const compact = (s: string) => s.replace(/\W/g, "");
export const entryPrefix = (sheet: Pick<Sheet, "staff" | "week">) => `TSX_${compact(sheet.staff)}_${compact(sheet.week)}_`;

export function entriesFor(sheet: Sheet): TimeEntry[] {
  const dates = weekDates(sheet.week);
  const out: TimeEntry[] = [];
  for (const r of sheet.rows) {
    if (!r.ref.startsWith("task:")) continue;
    r.hours.forEach((h, i) => {
      if (h > 0) out.push({ id: `${entryPrefix(sheet)}${compact(r.ref)}_${i}`, task: r.ref.slice(5), staff: sheet.staff, date: dates[i], hours: h, note: "From approved timesheet" });
    });
  }
  return out;
}

const day = (n: number) => iso(new Date(Date.now() + n * DAY));

export const seedSheets = (): Sheet[] => {
  const week = weekStartOf(day(-7), 1);
  const staff = "S-1001";
  return [
    {
      id: sheetId(staff, week), staff, week, status: "Submitted", submittedAt: day(-3), decidedAt: "", note: "",
      rows: [
        { ref: "task:T-1003", hours: [9, 9, 9, 9, 0, 4, 0] },
        { ref: "code:Meeting", hours: [1, 1, 0, 0, 0, 0, 0] },
      ],
    },
  ];
};
