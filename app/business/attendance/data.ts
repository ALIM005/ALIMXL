export const SHIFT_KEY = "alimxl.att.shifts.v1";
export const STAFF_KEY = "alimxl.att.staff.v1";
export const REC_KEY = "alimxl.att.records.v1";

export interface Shift {
  id: string;
  name: string;
  start: string;
  end: string;
  grace: number;
  breakMin: number;
  offDays: number[];
}

export interface Staff {
  id: string;
  name: string;
  dept: string;
  shift: string;
  since: string;
  active: boolean;
}

export interface Rec {
  staff: string;
  date: string;
  in: string;
  out: string;
  leave: boolean;
}

export type DayStatus = "Present" | "Late" | "Half day" | "Absent" | "Leave" | "Off" | "Not yet" | "Upcoming";

export const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export const toMin = (hm: string) => {
  const [h, m] = hm.split(":").map((x) => parseInt(x, 10));
  return (h || 0) * 60 + (m || 0);
};

export const nowHM = () => {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};

export const weekday = (date: string) => new Date(`${date}T00:00:00`).getDay();

export const fmtHours = (min: number) => `${Math.floor(min / 60)}h ${String(Math.round(min % 60)).padStart(2, "0")}m`;

export interface DayInfo {
  status: DayStatus;
  worked: number;
  overtime: number;
  lateMin: number;
}

export function dayInfo(shift: Shift | undefined, rec: Rec | undefined, date: string, today: string): DayInfo {
  const none = { worked: 0, overtime: 0, lateMin: 0 };
  if (rec?.leave) return { status: "Leave", ...none };
  const off = shift ? shift.offDays.includes(weekday(date)) : false;
  const hasIn = !!rec && rec.in !== "";
  if (!hasIn) {
    if (off) return { status: "Off", ...none };
    if (date > today) return { status: "Upcoming", ...none };
    if (date === today) return { status: "Not yet", ...none };
    return { status: "Absent", ...none };
  }
  const start = shift ? toMin(shift.start) : 0;
  const end = shift ? toMin(shift.end) : 0;
  const brk = shift ? shift.breakMin : 0;
  const scheduled = shift ? ((end - start + 1440) % 1440) - brk : 0;
  const inM = toMin(rec!.in);
  let worked = 0;
  if (rec!.out !== "") {
    let span = toMin(rec!.out) - inM;
    if (span < 0) span += 1440;
    worked = Math.max(0, span - brk);
  }
  const lateMin = shift && !off ? Math.max(0, inM - start - shift.grace) : 0;
  const overtime = rec!.out !== "" ? (off ? worked : Math.max(0, worked - scheduled)) : 0;
  let status: DayStatus = lateMin > 0 ? "Late" : "Present";
  if (!off && rec!.out !== "" && scheduled > 0 && worked < scheduled / 2) status = "Half day";
  return { status, worked, overtime, lateMin };
}

const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export const seedShifts = (): Shift[] => [
  { id: "SH-1001", name: "General", start: "09:00", end: "18:00", grace: 10, breakMin: 60, offDays: [5] },
  { id: "SH-1002", name: "Night", start: "21:00", end: "06:00", grace: 10, breakMin: 45, offDays: [5] },
];

export const seedStaff = (): Staff[] => [
  { id: "S-1001", name: "Karim Hossain", dept: "Accounts", shift: "SH-1001", since: day(-2), active: true },
  { id: "S-1002", name: "Nasrin Akter", dept: "Sales", shift: "SH-1001", since: day(-2), active: true },
  { id: "S-1003", name: "Rafiq Islam", dept: "Production", shift: "SH-1001", since: day(-2), active: true },
];

export const seedRecords = (): Rec[] => [
  { staff: "S-1001", date: day(-1), in: "08:55", out: "18:05", leave: false },
  { staff: "S-1002", date: day(-1), in: "09:25", out: "18:00", leave: false },
  { staff: "S-1001", date: day(-2), in: "09:02", out: "19:30", leave: false },
  { staff: "S-1002", date: day(-2), in: "", out: "", leave: true },
];
