export const PRODUCT_KEY = "alimxl.shop.products.v1";
export const ORDER_KEY = "alimxl.shop.orders.v1";

export interface Product {
  id: string;
  sku: string;
  name: string;
  category: string;
  price: number;
  cost: number;
  stock: number;
  reorder: number;
  active: boolean;
}

export interface OrderLine {
  product: string;
  name: string;
  qty: number;
  price: number;
}

export type OrderStatus = "Pending" | "Processing" | "Packed" | "Shipped" | "Delivered" | "Cancelled" | "Returned";
export type PayStatus = "Unpaid" | "Paid" | "Refunded";

export interface Order {
  id: string;
  date: string;
  name: string;
  phone: string;
  address: string;
  lines: OrderLine[];
  discount: number;
  shipping: number;
  taxRate: number;
  payMethod: string;
  payStatus: PayStatus;
  status: OrderStatus;
  courier: string;
  tracking: string;
  notes: string;
}

export const STATUSES: OrderStatus[] = ["Pending", "Processing", "Packed", "Shipped", "Delivered", "Cancelled", "Returned"];
export const PAY_METHODS = ["Cash on delivery", "bKash", "Nagad", "Card", "Bank transfer"];

export const NEXT: Record<OrderStatus, OrderStatus[]> = {
  Pending: ["Processing", "Cancelled"],
  Processing: ["Packed", "Cancelled"],
  Packed: ["Shipped", "Cancelled"],
  Shipped: ["Delivered", "Returned"],
  Delivered: ["Returned"],
  Cancelled: [],
  Returned: [],
};

export const OPEN: OrderStatus[] = ["Pending", "Processing", "Packed", "Shipped"];

export const round2 = (n: number) => Math.round((n + Number.EPSILON) * 100) / 100;

export function orderTotals(o: Pick<Order, "lines" | "discount" | "shipping" | "taxRate">) {
  const subtotal = round2(o.lines.reduce((s, l) => s + l.qty * l.price, 0));
  const discount = Math.min(Math.max(0, o.discount), subtotal);
  const tax = round2(((subtotal - discount) * Math.max(0, o.taxRate)) / 100);
  const total = round2(subtotal - discount + tax + Math.max(0, o.shipping));
  return { subtotal, discount, tax, total };
}

export const orderTotal = (o: Order) => orderTotals(o).total;

export const isLive = (o: Order) => o.status !== "Cancelled" && o.status !== "Returned";

export function nextOrderId(existing: string[]) {
  const year = new Date().getFullYear();
  let max = 0;
  for (const id of existing) {
    const p = id.split("-");
    if (p[1] === String(year)) max = Math.max(max, parseInt(p[2] ?? "0", 10) || 0);
  }
  return `ORD-${year}-${String(max + 1).padStart(4, "0")}`;
}

const day = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);

export const seedProducts = (): Product[] => [
  { id: "P-1001", sku: "TS-BLK-M", name: "Cotton T-Shirt (Black, M)", category: "Apparel", price: 650, cost: 380, stock: 38, reorder: 15, active: true },
  { id: "P-1002", sku: "WB-1L", name: "Steel Water Bottle 1L", category: "Home", price: 890, cost: 520, stock: 12, reorder: 15, active: true },
  { id: "P-1003", sku: "EB-BT5", name: "Wireless Earbuds", category: "Electronics", price: 2450, cost: 1650, stock: 20, reorder: 8, active: true },
];

export const seedOrders = (): Order[] => {
  const y = new Date().getFullYear();
  return [
    {
      id: `ORD-${y}-0001`, date: day(-6), name: "Sabrina Akter", phone: "01700000001", address: "House 12, Road 5, Dhaka",
      lines: [{ product: "P-1001", name: "Cotton T-Shirt (Black, M)", qty: 2, price: 650 }], discount: 0, shipping: 80, taxRate: 0,
      payMethod: "bKash", payStatus: "Paid", status: "Delivered", courier: "Pathao", tracking: "PT-90311", notes: "",
    },
    {
      id: `ORD-${y}-0002`, date: day(-1), name: "Tanvir Hasan", phone: "01800000002", address: "Agrabad, Chattogram",
      lines: [{ product: "P-1003", name: "Wireless Earbuds", qty: 1, price: 2450 }], discount: 100, shipping: 120, taxRate: 0,
      payMethod: "Cash on delivery", payStatus: "Unpaid", status: "Packed", courier: "", tracking: "", notes: "",
    },
  ];
};
