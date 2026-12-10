export const WH_KEY = "alimxl.logistics.warehouses.v1";
export const ITEM_KEY = "alimxl.logistics.items.v1";
export const MOVE_KEY = "alimxl.logistics.moves.v1";
export const DLV_KEY = "alimxl.logistics.deliveries.v1";

export type MoveType = "Receipt" | "Issue" | "Transfer out" | "Transfer in" | "Adjustment";
export type DStatus = "Pending" | "Dispatched" | "In transit" | "Delivered" | "Failed" | "Returned" | "Cancelled";

export const DSTATUS_FLOW: DStatus[] = ["Pending", "Dispatched", "In transit", "Delivered"];

export interface Warehouse {
  id: string;
  name: string;
  address: string;
  active: boolean;
}

export interface Item {
  id: string;
  sku: string;
  name: string;
  unit: string;
  barcode: string;
  reorder: number;
  cost: number;
  active: boolean;
}

export interface Move {
  id: string;
  at: string;
  item: string;
  wh: string;
  type: MoveType;
  qty: number;
  unitCost: number;
  ref: string;
  note: string;
}

export interface DLine {
  item: string;
  qty: number;
}

export interface DEvent {
  at: string;
  status: DStatus | "Created";
  note: string;
}

export interface Delivery {
  id: string;
  customer: string;
  name: string;
  phone: string;
  address: string;
  invoice: string;
  wh: string;
  lines: DLine[];
  driver: string;
  vehicle: string;
  eta: string;
  status: DStatus;
  events: DEvent[];
  receiver: string;
  pod: string;
}

const r2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;
export const round2 = r2;

export const stamp = () => {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export const onHand = (moves: Move[], item: string, wh?: string) =>
  r2(moves.filter((m) => m.item === item && (!wh || m.wh === wh)).reduce((s, m) => s + m.qty, 0));

export function receiveCost(totalBefore: number, costBefore: number, qty: number, price: number) {
  const after = totalBefore + qty;
  if (after <= 0) return price;
  return r2((Math.max(0, totalBefore) * costBefore + qty * price) / after);
}

export const isFinal = (s: DStatus) => s === "Delivered" || s === "Returned" || s === "Cancelled";

export function nextDoc(prefix: string, ids: string[]) {
  const y = new Date().getFullYear();
  let max = 0;
  for (const id of ids) {
    const p = id.split("-");
    if (p[0] === prefix && p[1] === String(y)) max = Math.max(max, parseInt(p[2] ?? "0", 10) || 0);
  }
  return `${prefix}-${y}-${String(max + 1).padStart(4, "0")}`;
}

export function nextSeq(prefix: string, ids: string[]) {
  let max = 1000;
  for (const id of ids) {
    const n = parseInt(id.split("-")[1] ?? "0", 10);
    if (id.startsWith(`${prefix}-`) && !Number.isNaN(n) && n > max) max = n;
  }
  return `${prefix}-${max + 1}`;
}

const ago = (h: number) => {
  const d = new Date(Date.now() - h * 3600000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};
const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export const seedWarehouses = (): Warehouse[] => [
  { id: "WH-1001", name: "Main Warehouse", address: "Dhaka", active: true },
  { id: "WH-1002", name: "Factory Store", address: "Gazipur", active: true },
];

export const seedItems = (): Item[] => [
  { id: "ITM-1001", sku: "MTR-001", name: "Industrial Motor", unit: "pcs", barcode: "8901000000011", reorder: 5, cost: 9000, active: true },
  { id: "ITM-1002", sku: "VLV-002", name: "Hydraulic Valve", unit: "pcs", barcode: "8901000000028", reorder: 20, cost: 2400, active: true },
  { id: "ITM-1003", sku: "CNC-003", name: "CNC Component", unit: "pcs", barcode: "8901000000035", reorder: 50, cost: 600, active: true },
];

export const seedMoves = (): Move[] => {
  const y = new Date().getFullYear();
  return [
    { id: "MV-1001", at: ago(300), item: "ITM-1001", wh: "WH-1001", type: "Receipt", qty: 12, unitCost: 9000, ref: "Opening stock", note: "" },
    { id: "MV-1002", at: ago(300), item: "ITM-1002", wh: "WH-1001", type: "Receipt", qty: 18, unitCost: 2400, ref: "Opening stock", note: "" },
    { id: "MV-1003", at: ago(300), item: "ITM-1003", wh: "WH-1002", type: "Receipt", qty: 100, unitCost: 600, ref: "Opening stock", note: "" },
    { id: "MV-1004", at: ago(20), item: "ITM-1001", wh: "WH-1001", type: "Issue", qty: -4, unitCost: 9000, ref: `DL-${y}-0001`, note: "Delivery dispatched" },
  ];
};

export const seedDeliveries = (): Delivery[] => {
  const y = new Date().getFullYear();
  return [
    {
      id: `DL-${y}-0001`, customer: "C-1001", name: "Rahim Uddin", phone: "01700000001", address: "Dhaka", invoice: `INV-${y}-0001`, wh: "WH-1001",
      lines: [{ item: "ITM-1001", qty: 4 }], driver: "S-1003", vehicle: "AST-1002", eta: day(1), status: "In transit", receiver: "", pod: "",
      events: [{ at: ago(24), status: "Created", note: "" }, { at: ago(20), status: "Dispatched", note: "Stock issued" }, { at: ago(5), status: "In transit", note: "" }],
    },
    {
      id: `DL-${y}-0002`, customer: "C-1002", name: "Nadia Karim", phone: "01700000002", address: "Chattogram", invoice: `INV-${y}-0002`, wh: "WH-1001",
      lines: [{ item: "ITM-1002", qty: 10 }], driver: "", vehicle: "", eta: day(3), status: "Pending", receiver: "", pod: "",
      events: [{ at: ago(2), status: "Created", note: "" }],
    },
  ];
};
