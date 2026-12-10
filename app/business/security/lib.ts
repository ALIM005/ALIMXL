export const LAST_BACKUP_KEY = "alimxl.sec.lastBackup";
export const ROLES_KEY = "alimxl.sec.roles.v1";

export const MODULES = ["Accounting", "Sales", "Purchase", "Inventory", "Production", "HR", "Attendance", "Payroll", "E-Commerce", "Reports", "Support", "Security", "Settings"];
export const ACTIONS = ["View", "Create", "Edit", "Delete", "Approve", "Export"] as const;
export type Action = (typeof ACTIONS)[number];

export interface Role {
  id: string;
  name: string;
  desc: string;
  locked: boolean;
  perms: Record<string, Action[]>;
}

const all = (): Record<string, Action[]> => Object.fromEntries(MODULES.map((m) => [m, [...ACTIONS]]));
const pick = (spec: Record<string, Action[]>): Record<string, Action[]> => Object.fromEntries(MODULES.map((m) => [m, spec[m] ?? []]));
const RW: Action[] = ["View", "Create", "Edit", "Export"];
const VIEW: Action[] = ["View", "Export"];

export const seedRoles = (): Role[] => [
  { id: "R-1001", name: "Owner", desc: "Full control of everything, including security.", locked: true, perms: all() },
  { id: "R-1002", name: "Administrator", desc: "Runs the business day to day. Full access.", locked: false, perms: all() },
  {
    id: "R-1003", name: "Accountant", desc: "Books, sales documents and reports.", locked: false,
    perms: pick({ Accounting: [...ACTIONS], Sales: [...RW, "Approve"], Purchase: [...RW, "Approve"], Reports: VIEW, Payroll: ["View"] }),
  },
  { id: "R-1004", name: "HR Manager", desc: "People, attendance and payroll.", locked: false, perms: pick({ HR: [...ACTIONS], Attendance: [...ACTIONS], Payroll: [...RW, "Approve"], Reports: VIEW }) },
  { id: "R-1005", name: "Sales Executive", desc: "Quotes, invoices and online orders.", locked: false, perms: pick({ Sales: RW, "E-Commerce": RW, Inventory: ["View"], Reports: ["View"] }) },
  { id: "R-1006", name: "Operations Lead", desc: "Stock, purchasing and production.", locked: false, perms: pick({ Inventory: [...RW, "Approve"], Purchase: RW, Production: [...RW, "Approve"], Reports: VIEW }) },
  { id: "R-1007", name: "Viewer", desc: "Read-only access to reports.", locked: false, perms: pick({ Reports: ["View"], Sales: ["View"], Inventory: ["View"] }) },
];
