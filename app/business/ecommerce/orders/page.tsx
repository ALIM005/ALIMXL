"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, num, td, th, tableWrap, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { NEXT, OPEN, ORDER_KEY, PAY_METHODS, PRODUCT_KEY, STATUSES, isLive, nextOrderId, orderTotal, orderTotals, seedOrders, seedProducts } from "../data";
import type { Order, OrderLine, OrderStatus, PayStatus, Product } from "../data";

const STATUS_KIND: Record<OrderStatus, Kind> = {
  Pending: "warn", Processing: "info", Packed: "info", Shipped: "info", Delivered: "ok", Cancelled: "mute", Returned: "bad",
};
const PAY_KIND: Record<PayStatus, Kind> = { Unpaid: "warn", Paid: "ok", Refunded: "mute" };

const blank = { name: "", phone: "", address: "", discount: "0", shipping: "0", taxRate: "0", payMethod: PAY_METHODS[0], payStatus: "Unpaid" as PayStatus, notes: "" };

export default function OrdersPage() {
  const [orders, setOrders] = useStore<Order[]>(ORDER_KEY, seedOrders);
  const [products, setProducts] = useStore<Product[]>(PRODUCT_KEY, seedProducts);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"All" | OrderStatus>("All");
  const [creating, setCreating] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);
  const [form, setForm] = useState(blank);
  const [lines, setLines] = useState<OrderLine[]>([]);
  const [pick, setPick] = useState("");
  const [pickQty, setPickQty] = useState("1");
  const [courier, setCourier] = useState("");
  const [tracking, setTracking] = useState("");
  const m = (n: number) => money(settings.currency, n);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return [...orders]
      .filter((o) => (filter === "All" || o.status === filter) && (!t || `${o.id} ${o.name} ${o.phone}`.toLowerCase().includes(t)))
      .sort((a, b) => (a.id < b.id ? 1 : -1));
  }, [orders, q, filter]);

  const stats = useMemo(() => {
    const month = today().slice(0, 7);
    const live = orders.filter(isLive);
    return {
      open: orders.filter((o) => OPEN.includes(o.status)).length,
      toShip: orders.filter((o) => o.status === "Packed").length,
      sales: live.filter((o) => o.date.startsWith(month)).reduce((s, o) => s + orderTotal(o), 0),
      unpaid: live.filter((o) => o.payStatus === "Unpaid").reduce((s, o) => s + orderTotal(o), 0),
    };
  }, [orders]);

  const set = (k: keyof typeof blank, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const sellable = products.filter((p) => p.active && p.stock > 0);
  const draft = orderTotals({ lines, discount: parseFloat(form.discount) || 0, shipping: parseFloat(form.shipping) || 0, taxRate: parseFloat(form.taxRate) || 0 });

  const startNew = () => {
    setForm(blank);
    setLines([]);
    setPick("");
    setPickQty("1");
    setCreating(true);
  };

  const addLine = () => {
    const p = products.find((x) => x.id === pick);
    const qty = parseInt(pickQty, 10);
    if (!p || !(qty > 0)) return;
    const have = lines.find((l) => l.product === p.id)?.qty ?? 0;
    if (have + qty > p.stock) {
      window.alert(`Only ${p.stock} in stock for ${p.name}.`);
      return;
    }
    setLines((prev) =>
      have > 0 ? prev.map((l) => (l.product === p.id ? { ...l, qty: l.qty + qty } : l)) : [...prev, { product: p.id, name: p.name, qty, price: p.price }],
    );
    setPickQty("1");
  };

  const create = () => {
    if (!form.name.trim() || !form.phone.trim() || !form.address.trim()) {
      window.alert("Customer name, phone and address are required.");
      return;
    }
    if (lines.length === 0) {
      window.alert("Add at least one product.");
      return;
    }
    const id = nextOrderId(orders.map((o) => o.id));
    const order: Order = {
      id, date: today(), name: form.name.trim(), phone: form.phone.trim(), address: form.address.trim(), lines,
      discount: Math.max(0, parseFloat(form.discount) || 0), shipping: Math.max(0, parseFloat(form.shipping) || 0), taxRate: Math.max(0, parseFloat(form.taxRate) || 0),
      payMethod: form.payMethod, payStatus: form.payStatus, status: "Pending", courier: "", tracking: "", notes: form.notes.trim(),
    };
    setOrders((prev) => [...prev, order]);
    setProducts((prev) => prev.map((p) => { const l = lines.find((x) => x.product === p.id); return l ? { ...p, stock: p.stock - l.qty } : p; }));
    logActivity("E-Commerce", `Order created: ${id} (${m(orderTotal(order))})`);
    setCreating(false);
  };

  const view = orders.find((o) => o.id === viewId) ?? null;
  const openView = (o: Order) => {
    setCourier(o.courier);
    setTracking(o.tracking);
    setViewId(o.id);
  };
  const patch = (id: string, change: Partial<Order>) => setOrders((prev) => prev.map((o) => (o.id === id ? { ...o, ...change } : o)));

  const move = (o: Order, to: OrderStatus) => {
    const restock = to === "Cancelled" || to === "Returned";
    if (restock && !window.confirm(`Mark ${o.id} as ${to}? Items go back into stock.`)) return;
    const change: Partial<Order> = { status: to };
    if (to === "Delivered" && o.payMethod === "Cash on delivery" && o.payStatus === "Unpaid") change.payStatus = "Paid";
    if (restock && o.payStatus === "Paid" && window.confirm("Payment was received. Mark it as refunded?")) change.payStatus = "Refunded";
    if (to === "Shipped") {
      change.courier = courier.trim();
      change.tracking = tracking.trim();
    }
    patch(o.id, change);
    if (restock) {
      setProducts((prev) => prev.map((p) => { const l = o.lines.find((x) => x.product === p.id); return l ? { ...p, stock: p.stock + l.qty } : p; }));
    }
    logActivity("E-Commerce", `${o.id}: ${o.status} to ${to}`);
  };

  const saveShipping = (o: Order) => {
    patch(o.id, { courier: courier.trim(), tracking: tracking.trim() });
    logActivity("E-Commerce", `${o.id}: shipping details updated`);
  };

  const setPaid = (o: Order, s: PayStatus) => {
    patch(o.id, { payStatus: s });
    logActivity("E-Commerce", `${o.id}: payment ${s}`);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Orders"
        desc="Create orders, track them from Pending to Delivered, and record payment. Stock is reserved on creation and restored on cancel or return."
        right={<button className={btnPrimary} onClick={startNew}>+ New order</button>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Open orders" value={stats.open} sub="not delivered or closed" />
        <Stat label="Ready to ship" value={stats.toShip} sub="status Packed" />
        <Stat label="Sales this month" value={m(stats.sales)} sub="excl. cancelled and returned" />
        <Stat label="Payment pending" value={m(stats.unpaid)} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search order, name or phone..." value={q} onChange={(e) => setQ(e.target.value)} />
        {(["All", ...STATUSES] as ("All" | OrderStatus)[]).map((s) => (
          <Chip key={s} active={filter === s} onClick={() => setFilter(s)}>{s}</Chip>
        ))}
      </div>

      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Order</th><th className={th}>Customer</th><th className={`${th} text-right`}>Total</th><th className={th}>Payment</th><th className={th}>Status</th><th className={th}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((o) => (
              <tr key={o.id}>
                <td className={td}><div className="font-bold text-[#00682A]">{o.id}</div><div className="text-xs text-[#4B6355]">{o.date}</div></td>
                <td className={td}><div className="font-semibold">{o.name}</div><div className="text-xs text-[#4B6355]">{o.phone}</div></td>
                <td className={`${td} text-right font-semibold`}>{m(orderTotal(o))}</td>
                <td className={td}><div className="text-xs">{o.payMethod}</div><Badge kind={PAY_KIND[o.payStatus]}>{o.payStatus}</Badge></td>
                <td className={td}><Badge kind={STATUS_KIND[o.status]}>{o.status}</Badge></td>
                <td className={td}><button className={btnGhost} onClick={() => openView(o)}>Open</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No orders match." />}
      </div>

      {creating && (
        <Modal title="New order" wide onClose={() => setCreating(false)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Customer name"><input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Phone"><input className={inputCls} value={form.phone} onChange={(e) => set("phone", e.target.value)} /></Field>
          </div>
          <Field label="Delivery address"><input className={inputCls} value={form.address} onChange={(e) => set("address", e.target.value)} /></Field>

          <div className="mb-3 rounded-xl border border-[#CFE5D5] p-3">
            <div className="flex flex-wrap items-end gap-2">
              <div className="min-w-[200px] flex-1">
                <span className="mb-1 block text-xs font-semibold text-[#35523F]">Product</span>
                <select className={inputCls} value={pick} onChange={(e) => setPick(e.target.value)}>
                  <option value="">Select product...</option>
                  {sellable.map((p) => <option key={p.id} value={p.id}>{p.name} ({p.stock} in stock) - {m(p.price)}</option>)}
                </select>
              </div>
              <div className="w-24">
                <span className="mb-1 block text-xs font-semibold text-[#35523F]">Qty</span>
                <input type="number" min="1" className={inputCls} value={pickQty} onChange={(e) => setPickQty(e.target.value)} />
              </div>
              <button className={btnPrimary} onClick={addLine}>Add</button>
            </div>
            {lines.length > 0 && (
              <table className="mt-3 w-full text-sm text-[#0B2E17]">
                <tbody>
                  {lines.map((l) => (
                    <tr key={l.product} className="border-t border-[#E3F4E8]">
                      <td className="py-1.5">{l.name}</td>
                      <td className="py-1.5 text-right">{l.qty} x {m(l.price)}</td>
                      <td className="py-1.5 text-right font-semibold">{m(l.qty * l.price)}</td>
                      <td className="py-1.5 text-right"><button className={btnGhost} onClick={() => setLines((p) => p.filter((x) => x.product !== l.product))}>Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Discount (amount)"><input type="number" min="0" className={inputCls} value={form.discount} onChange={(e) => set("discount", e.target.value)} /></Field>
            <Field label="Shipping charge"><input type="number" min="0" className={inputCls} value={form.shipping} onChange={(e) => set("shipping", e.target.value)} /></Field>
            <Field label="Tax / VAT %"><input type="number" min="0" className={inputCls} value={form.taxRate} onChange={(e) => set("taxRate", e.target.value)} /></Field>
            <Field label="Payment method">
              <select className={inputCls} value={form.payMethod} onChange={(e) => set("payMethod", e.target.value)}>
                {PAY_METHODS.map((x) => <option key={x}>{x}</option>)}
              </select>
            </Field>
            <Field label="Payment status">
              <select className={inputCls} value={form.payStatus} onChange={(e) => set("payStatus", e.target.value)}>
                <option>Unpaid</option><option>Paid</option>
              </select>
            </Field>
            <Field label="Notes"><input className={inputCls} value={form.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
          </div>

          <div className="mb-4 ml-auto w-full max-w-xs space-y-1 text-sm text-[#0B2E17]">
            <div className="flex justify-between"><span>Subtotal</span><span>{m(draft.subtotal)}</span></div>
            <div className="flex justify-between"><span>Discount</span><span>- {m(draft.discount)}</span></div>
            <div className="flex justify-between"><span>Tax</span><span>{m(draft.tax)}</span></div>
            <div className="flex justify-between"><span>Shipping</span><span>{m(Math.max(0, parseFloat(form.shipping) || 0))}</span></div>
            <div className="flex justify-between border-t border-[#CFE5D5] pt-1 text-base font-black"><span>Total</span><span>{m(draft.total)}</span></div>
          </div>
          <div className="flex justify-end gap-2">
            <button className={btnGhost} onClick={() => setCreating(false)}>Cancel</button>
            <button className={btnPrimary} onClick={create}>Create order</button>
          </div>
        </Modal>
      )}

      {view && (
        <Modal title={view.id} wide onClose={() => setViewId(null)}>
          <div className="mb-3 flex flex-wrap items-center gap-2">
            <Badge kind={STATUS_KIND[view.status]}>{view.status}</Badge>
            <Badge kind={PAY_KIND[view.payStatus]}>{view.payStatus}</Badge>
            <span className="text-sm text-[#4B6355]">{view.date} - {view.payMethod}</span>
          </div>
          <div className="mb-3 rounded-xl bg-[#F2FAF5] p-3 text-sm text-[#0B2E17]">
            <div className="font-bold">{view.name} - {view.phone}</div>
            <div>{view.address}</div>
            {view.notes && <div className="mt-1 text-[#4B6355]">Note: {view.notes}</div>}
          </div>
          <table className="mb-3 w-full text-sm text-[#0B2E17]">
            <tbody>
              {view.lines.map((l) => (
                <tr key={l.product} className="border-t border-[#E3F4E8]">
                  <td className="py-1.5">{l.name}</td>
                  <td className="py-1.5 text-right">{num(l.qty)} x {m(l.price)}</td>
                  <td className="py-1.5 text-right font-semibold">{m(l.qty * l.price)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {(() => {
            const t = orderTotals(view);
            return (
              <div className="mb-4 ml-auto w-full max-w-xs space-y-1 text-sm text-[#0B2E17]">
                <div className="flex justify-between"><span>Subtotal</span><span>{m(t.subtotal)}</span></div>
                <div className="flex justify-between"><span>Discount</span><span>- {m(t.discount)}</span></div>
                <div className="flex justify-between"><span>Tax ({view.taxRate}%)</span><span>{m(t.tax)}</span></div>
                <div className="flex justify-between"><span>Shipping</span><span>{m(view.shipping)}</span></div>
                <div className="flex justify-between border-t border-[#CFE5D5] pt-1 text-base font-black"><span>Total</span><span>{m(t.total)}</span></div>
              </div>
            );
          })()}

          {OPEN.includes(view.status) && (
            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              <Field label="Courier"><input className={inputCls} value={courier} onChange={(e) => setCourier(e.target.value)} /></Field>
              <Field label="Tracking number"><input className={inputCls} value={tracking} onChange={(e) => setTracking(e.target.value)} /></Field>
              <div className="flex items-end pb-3"><button className={btnGhost} onClick={() => saveShipping(view)}>Save shipping info</button></div>
            </div>
          )}
          {!OPEN.includes(view.status) && (view.courier || view.tracking) && (
            <p className="mb-4 text-sm text-[#4B6355]">Courier: {view.courier || "-"} - Tracking: {view.tracking || "-"}</p>
          )}

          <div className="flex flex-wrap gap-2">
            {NEXT[view.status].map((s) => (
              <button key={s} className={s === "Cancelled" || s === "Returned" ? btnGhost : btnPrimary} onClick={() => move(view, s)}>
                {s === "Cancelled" ? "Cancel order" : s === "Returned" ? "Mark returned" : `Mark ${s}`}
              </button>
            ))}
            {view.payStatus === "Unpaid" && isLive(view) && <button className={btnGhost} onClick={() => setPaid(view, "Paid")}>Mark paid</button>}
            {view.payStatus === "Paid" && !isLive(view) && <button className={btnGhost} onClick={() => setPaid(view, "Refunded")}>Mark refunded</button>}
          </div>
        </Modal>
      )}
    </main>
  );
}
