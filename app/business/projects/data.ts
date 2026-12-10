import type { PayConfig, Profile } from "../payroll/data";

export const PRJ_KEY = "alimxl.projects.projects.v1";
export const TASK_KEY = "alimxl.projects.tasks.v1";
export const TIME_KEY = "alimxl.projects.time.v1";
export const EXP_KEY = "alimxl.projects.expenses.v1";
export const SEL_KEY = "alimxl.projects.selected.v1";

export type PStatus = "Planning" | "Active" | "On hold" | "Completed" | "Cancelled";
export type Priority = "Low" | "Medium" | "High";
export type TStatus = "Todo" | "Doing" | "Review" | "Done";
export type Health = "Green" | "Amber" | "Red" | "Done" | "Idle";

export const PSTATUS: PStatus[] = ["Planning", "Active", "On hold", "Completed", "Cancelled"];
export const PRIORITIES: Priority[] = ["Low", "Medium", "High"];
export const TSTATUS: TStatus[] = ["Todo", "Doing", "Review", "Done"];
export const EXP_CATS = ["Materials", "Travel", "Software", "Subcontract", "Other"];

export interface Project {
  id: string;
  name: string;
  client: string;
  manager: string;
  start: string;
  end: string;
  budget: number;
  contract: number;
  status: PStatus;
  priority: Priority;
  notes: string;
}

export interface Task {
  id: string;
  project: string;
  title: string;
  assignee: string;
  status: TStatus;
  priority: Priority;
  start: string;
  due: string;
  est: number;
  blockedBy: string;
  milestone: boolean;
  doneDate: string;
}

export interface TimeEntry {
  id: string;
  task: string;
  staff: string;
  date: string;
  hours: number;
  note: string;
}

export interface Expense {
  id: string;
  project: string;
  date: string;
  category: string;
  amount: number;
  note: string;
}

const r2 = (n: number) => Math.round(n * 100) / 100;
const DAY = 86400000;

export const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
export const addDays = (date: string, n: number) => new Date(Date.parse(date) + n * DAY).toISOString().slice(0, 10);

const PCT: Record<TStatus, number> = { Todo: 0, Doing: 0.5, Review: 0.9, Done: 1 };

export function progress(tasks: Task[]) {
  const real = tasks.filter((t) => !t.milestone);
  if (real.length === 0) return 0;
  const w = (t: Task) => (t.est > 0 ? t.est : 1);
  const total = real.reduce((s, t) => s + w(t), 0);
  return real.reduce((s, t) => s + w(t) * PCT[t.status], 0) / total;
}

export function elapsed(p: Project, today: string) {
  const total = daysBetween(p.start, p.end);
  if (total <= 0) return today >= p.end ? 1 : 0;
  return Math.min(1, Math.max(0, daysBetween(p.start, today) / total));
}

export const labourRate = (staff: string, profiles: Profile[], cfg: PayConfig) => {
  const p = profiles.find((x) => x.staff === staff);
  return p && cfg.hoursPerMonth > 0 ? p.basic / cfg.hoursPerMonth : 0;
};

export function projectCost(p: Project, tasks: Task[], times: TimeEntry[], exps: Expense[], rate: (staff: string) => number) {
  const ids = new Set(tasks.filter((t) => t.project === p.id).map((t) => t.id));
  const mine = times.filter((t) => ids.has(t.task));
  const labour = r2(mine.reduce((s, t) => s + t.hours * rate(t.staff), 0));
  const expenses = r2(exps.filter((e) => e.project === p.id).reduce((s, e) => s + e.amount, 0));
  return { labour, expenses, total: r2(labour + expenses), hours: r2(mine.reduce((s, t) => s + t.hours, 0)) };
}

export function evm(p: Project, tasks: Task[], cost: number, today: string) {
  const pct = progress(tasks.filter((t) => t.project === p.id));
  const pv = p.budget * elapsed(p, today);
  const ev = p.budget * pct;
  const cpi = cost > 0 ? ev / cost : null;
  const spi = pv > 0 ? ev / pv : null;
  const eac = cpi && cpi > 0 ? p.budget / cpi : p.budget;
  return { pct, pv: r2(pv), ev: r2(ev), ac: cost, cpi, spi, eac: r2(eac) };
}

export function health(p: Project, e: ReturnType<typeof evm>, today: string): Health {
  if (p.status === "Completed") return "Done";
  if (p.status !== "Active") return "Idle";
  if (p.end < today && e.pct < 1) return "Red";
  const worst = Math.min(e.spi ?? 1, e.cpi ?? 1);
  if (worst < 0.8) return "Red";
  if (worst < 0.95) return "Amber";
  return "Green";
}

export const isBlocked = (t: Task, tasks: Task[]) => !!t.blockedBy && tasks.find((x) => x.id === t.blockedBy)?.status !== "Done";
export const isLate = (t: Task, today: string) => t.status !== "Done" && t.due < today;

const day = (n: number) => new Date(Date.now() + n * DAY).toISOString().slice(0, 10);

export const seedProjects = (): Project[] => [
  { id: "PRJ-1001", name: "Factory Line Upgrade", client: "Alpha Industries", manager: "S-1001", start: day(-30), end: day(30), budget: 200000, contract: 260000, status: "Active", priority: "High", notes: "" },
  { id: "PRJ-1002", name: "Warehouse Automation", client: "Delta Logistics", manager: "S-1002", start: day(7), end: day(90), budget: 150000, contract: 190000, status: "Planning", priority: "Medium", notes: "" },
];

export const seedTasks = (): Task[] => [
  { id: "T-1001", project: "PRJ-1001", title: "Site survey", assignee: "S-1001", status: "Done", priority: "Medium", start: day(-30), due: day(-22), est: 24, blockedBy: "", milestone: false, doneDate: day(-23) },
  { id: "T-1002", project: "PRJ-1001", title: "Design approval", assignee: "S-1002", status: "Done", priority: "High", start: day(-22), due: day(-12), est: 40, blockedBy: "T-1001", milestone: false, doneDate: day(-11) },
  { id: "T-1003", project: "PRJ-1001", title: "Equipment installation", assignee: "S-1001", status: "Doing", priority: "High", start: day(-10), due: day(12), est: 120, blockedBy: "T-1002", milestone: false, doneDate: "" },
  { id: "T-1004", project: "PRJ-1001", title: "Wiring and testing", assignee: "S-1003", status: "Todo", priority: "Medium", start: day(5), due: day(22), est: 80, blockedBy: "T-1003", milestone: false, doneDate: "" },
  { id: "T-1005", project: "PRJ-1001", title: "Client handover", assignee: "S-1001", status: "Todo", priority: "High", start: day(30), due: day(30), est: 0, blockedBy: "T-1004", milestone: true, doneDate: "" },
  { id: "T-1006", project: "PRJ-1002", title: "Requirement workshop", assignee: "S-1002", status: "Todo", priority: "Medium", start: day(7), due: day(14), est: 30, blockedBy: "", milestone: false, doneDate: "" },
];

export const seedTimes = (): TimeEntry[] => [
  { id: "TE-1001", task: "T-1001", staff: "S-1001", date: day(-26), hours: 22, note: "" },
  { id: "TE-1002", task: "T-1002", staff: "S-1002", date: day(-15), hours: 38, note: "" },
  { id: "TE-1003", task: "T-1003", staff: "S-1001", date: day(-3), hours: 40, note: "" },
];

export const seedExpenses = (): Expense[] => [
  { id: "EX-1001", project: "PRJ-1001", date: day(-14), category: "Materials", amount: 60000, note: "Panels and cables" },
  { id: "EX-1002", project: "PRJ-1001", date: day(-5), category: "Travel", amount: 4500, note: "" },
];
