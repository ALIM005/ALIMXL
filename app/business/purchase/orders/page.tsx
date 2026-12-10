"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, num, td, th, tableWrap, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { MAT_KEY, seedMaterials } from "../../production/data";
import type { Mat } from "../../production/data";
import { SET_KEY, money, round2, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { BILL_KEY, PO_KEY, SUP_KEY, addDays, nextDoc, poStage, poTotals, seedBills, seedOrders, seedSuppliers } from "../data";
import type { Bill, PO, POLine, PoStage, Supplier } from "../data";

const KIND: Record<PoStage, Kind> = { Draft: "mute", Sent: "info", Partial: "warn", Received: "ok", Cancelled: "mute" };
const FILTERS: ("All" | PoStage)[] = ["All", "Draft", "Sent", "Partial", "Received", "Cancelled"];

export default function OrdersPage() {
  const [orders, setOrders] = useStore<PO[]>(PO_KEY, seedOrders);
  const [suppliers] = useStore<Supplier[]>(SUP_KEY, seedSuppliers);
  const [mats, setMats] = useStore<Mat[]>(MAT_KEY, seedMaterials);
  const [bills, setBills] = useStore<Bill[]>(BILL_KEY, seedBills);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"All" | PoStage>("All");
  const [creating, setCreating] = useState(false);
  const [f, setF] = useState({ supplier: "", date: "", expected: "", taxRate: "0", notes: "" });
  const [lines, setLines] = useState<POLine[]>([]);
  const [pick, setPick] = useState("");
  const [desc, setDesc] = useState("");
  const [qty, setQty] = useState("1");
  const [price, setPrice] = useState("");
  const [viewId, setViewId] = useState<string | null>(null);
  const [recv, setRecv] = useState<Record<number, string> | null>(null);
  const now = today();
  const m = (n: number) => money(settings.currency, n);
  const supName = (id: string) => suppliers.find((s) => s.id === id)?.name ?? "(deleted)";

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return [...orders]
      .map((o) => ({ o, st: poStage(o) }))
      .filter(({ o, st }) => (filter === "All" || st === filter) && (!t || `${o.id} ${suppliers.find((s) => s.id === o.supplier)?.name ?? ""}`.toLowerCase().includes(t)))
      .sort((a, b) => (a.o.id < b.o.id ? 1 : -1));
  }, [orders, suppliers, q, filter]);

  const stats = useMemo(() => {
    const open = orders.filter((o) => ["Sent", "Partial"].includes(poStage(o)));
    return {
      open: open.length,
      onOrder: open.reduce((s, o) => s + o.lines.reduce((a, l) => a + Math.max(0, l.qty - l.received) * l.price, 0), 0),
      late: open.filter((o) => o.expected < now).length,
      toBill: orders.filter((o) => o.lines.some((l) => l.received > l.billed)).length,
    };
  }, [orders, now]);

  const startNew = () => {
    const s = suppliers[0];
    setF({ supplier: s?.id ?? "", date: now, expected: addDays(now, 7), taxRate: "0", notes: "" });
    setLines([]);
    setPick("");
    setDesc("");
    setQty("1");
    setPrice("");
    setCreating(true);
  };

  const onPick = (id: string) => {
    setPick(id);
    const mat = mats.find((x) => x.id === id);
    if (mat) {
      setDesc(mat.name);
      setPrice(String(mat.unitCost));
    }
  };

  const addLine = () => {
    const q2 = parseFloat(qty);
    const p2 = parseFloat(price);
    if (!desc.trim() || !(q2 > 0) || !(p2 >= 0)) return;
    setLines((p) => [...p, { desc: desc.trim(), qty: q2, price: p2, material: pick, received: 0, billed: 0 }]);
    setPick("");
    setDesc("");
    setQty("1");
    setPrice("");
  };

  const create = () => {
    if (!f.supplier || lines.length === 0) {
      window.alert("Choose a supplier and add at least one item.");
      return;
    }
    const id = nextDoc("PO", orders.map((o) => o.id));
    setOrders((p) => [...p, { id, supplier: f.supplier, date: f.date, expected: f.expected, lines, taxRate: Math.max(0, parseFloat(f.taxRate) || 0), status: "Draft", notes: f.notes.trim() }]);
    logActivity("Purchase", `Purchase order created: ${id}`);
    setCreating(false);
  };

  const view = orders.find((o) => o.id === viewId) ?? null;
  const patch = (id: string, change: Partial<PO>) => setOrders((p) => p.map((o) => (o.id === id ? { ...o, ...change } : o)));

  const send = (o: PO) => {
    patch(o.id, { status: "Sent" });
    logActivity("Purchase", `Purchase order sent: ${o.id}`);
  };

  const cancel = (o: PO) => {
    if (o.lines.some((l) => l.received > 0)) {
      window.alert("Goods were already received. An order with receipts cannot be cancelled.");
      return;
    }
    if (window.confirm(`Cancel ${o.id}?`)) {
      patch(o.id, { status: "Cancelled" });
      logActivity("Purchase", `Purchase order cancelled: ${o.id}`);
    }
  };

  const removeDraft = (o: PO) => {
    if (window.confirm(`Delete draft ${o.id}?`)) {
      setOrders((p) => p.filter((x) => x.id !== o.id));
      setViewId(null);
      logActivity("Purchase", `Draft order deleted: ${o.id}`);
    }
  };

  const startReceive = (o: PO) => {
    const init: Record<number, string> = {};
    o.lines.forEach((l, i) => { init[i] = String(Math.max(0, l.qty - l.received)); });
    setRecv(init);
  };

  const confirmReceive = (o: PO) => {
    if (!recv) return;
    const got = o.lines.map((l, i) => Math.min(Math.max(0, parseFloat(recv[i] ?? "0") || 0), Math.max(0, l.qty - l.received)));
    if (got.every((g) => g <= 0)) {
      window.alert("Enter a quantity to receive.");
      return;
    }
    patch(o.id, { lines: o.lines.map((l, i) => ({ ...l, received: round2(l.received + got[i]) })) });
    setMats((prev) =>
      prev.map((mat) => {
        let add = 0;
        let value = 0;
        o.lines.forEach((l, i) => {
          if (l.material === mat.id && got[i] > 0) {
            add += got[i];
            value += got[i] * l.price;
          }
        });
        if (add <= 0) return mat;
        const total = mat.stock + add;
        return { ...mat, stock: round2(total), unitCost: round2((mat.stock * mat.unitCost + value) / total) };
      }),
    );
    logActivity("Purchase", `Goods received: ${o.id} (${got.reduce((a, b) => a + b, 0)} units)`);
    setRecv(null);
  };

  const makeBill = (o: PO) => {
    const sup = suppliers.find((s) => s.id === o.supplier);
    const items = o.lines.map((l) => ({ l, qty: round2(l.received - l.billed) })).filter((x) => x.qty > 0);
    if (items.length === 0) {
      window.alert("Nothing received that is not already billed.");
      return;
    }
    const id = nextDoc("BILL", bills.map((b) => b.id));
    setBills((p) => [
      ...p,
      {
        id, supplier: o.supplier, ref: "", po: o.id, issued: now, due: addDays(now, sup?.terms ?? 30),
        lines: items.map((x) => ({ desc: x.l.desc, qty: x.qty, price: x.l.price })), discount: 0, taxRate: o.taxRate, state: "Draft", payments: [],
        account: items.every((x) => x.l.material) ? "1200" : "5900", notes: `From ${o.id}`,
      },
    ]);
    patch(o.id, { lines: o.lines.map((l) => ({ ...l, billed: l.received })) });
    logActivity("Purchase", `Draft bill ${id} created from ${o.id}`);
    window.alert(`Draft bill ${id} created. Open Bills to enter the supplier invoice number and post it.`);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Purchase Orders" desc="Order from suppliers, receive goods into stock, then bill what was received." right={<button className={btnPrimary} onClick={startNew} disabled={suppliers.length === 0}>+ New order</button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Open orders" value={stats.open} sub="sent, not fully received" />
        <Stat label="Still on order" value={m(stats.onOrder)} />
        <Stat label="Late deliveries" value={stats.late} sub="past expected date" />
        <Stat label="Received, not billed" value={stats.toBill} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search order or supplier..." value={q} onChange={(e) => setQ(e.target.value)} />
        {FILTERS.map((x) => <Chip key={x} active={filter === x} onClick={() => setFilter(x)}>{x}</Chip>)}
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Order</th><th className={th}>Supplier</th><th className={th}>Expected</th><th className={`${th} text-right`}>Total</th><th className={th}>Status</th><th className={th}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map(({ o, st }) => (
              <tr key={o.id}>
                <td className={td}><div className="font-bold text-[#00682A]">{o.id}</div><div className="text-xs text-[#4B6355]">{o.date}</div></td>
                <td className={td}>{supName(o.supplier)}</td>
                <td className={td}>{o.expected}{["Sent", "Partial"].includes(st) && o.expected < now && <div className="text-xs font-bold text-red-600">late</div>}</td>
                <td className={`${td} text-right font-semibold`}>{m(poTotals(o).total)}</td>
                <td className={td}><Badge kind={KIND[st]}>{st}</Badge></td>
                <td className={td}><button className={btnGhost} onClick={() => { setRecv(null); setViewId(o.id); }}>Open</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No purchase orders match." />}
      </div>

      {creating && (
        <Modal title="New purchase order" wide onClose={() => setCreating(false)}>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Supplier"><select className={inputCls} value={f.supplier} onChange={(e) => setF({ ...f, supplier: e.target.value })}>{suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
            <Field label="Order date"><input type="date" className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Expected delivery"><input type="date" className={inputCls} value={f.expected} onChange={(e) => setF({ ...f, expected: e.target.value })} /></Field>
          </div>
          <div className="mb-3 rounded-xl border border-[#CFE5D5] p-3">
            <div className="grid grid-cols-12 gap-2">
              <select className={`${inputCls} col-span-12 sm:col-span-4`} value={pick} onChange={(e) => onPick(e.target.value)}>
                <option value="">Other item (not in stock list)</option>
                {mats.map((x) => <option key={x.id} value={x.id}>{x.id} - {x.name}</option>)}
              </select>
              <input placeholder="Description" className={`${inputCls} col-span-12 sm:col-span-4`} value={desc} onChange={(e) => setDesc(e.target.value)} />
              <input type="number" min="0" placeholder="Qty" className={`${inputCls} col-span-5 sm:col-span-1`} value={qty} onChange={(e) => setQty(e.target.value)} />
              <input type="number" min="0" placeholder="Price" className={`${inputCls} col-span-5 sm:col-span-2`} value={price} onChange={(e) => setPrice(e.target.value)} />
              <button className={`${btnPrimary} col-span-2 sm:col-span-1`} onClick={addLine}>Add</button>
            </div>
            {lines.length > 0 && (
              <table className="mt-3 w-full text-sm text-[#0B2E17]">
                <tbody>
                  {lines.map((l, i) => (
                    <tr key={i} className="border-t border-[#E3F4E8]">
                      <td className="py-1.5">{l.desc}{l.material && <span className="text-xs text-[#00682A]"> ({l.material})</span>}</td>
                      <td className="py-1.5 text-right">{num(l.qty)} x {m(l.price)}</td>
                      <td className="py-1.5 text-right font-semibold">{m(l.qty * l.price)}</td>
                      <td className="py-1.5 text-right"><button className={btnGhost} onClick={() => setLines((p) => p.filter((_, j) => j !== i))}>Remove</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Tax / VAT %"><input type="number" min="0" className={inputCls} value={f.taxRate} onChange={(e) => setF({ ...f, taxRate: e.target.value })} /></Field>
            <Field label="Notes"><input className={inputCls} value={f.notes} onChange={(e) => setF({ ...f, notes: e.target.value })} /></Field>
          </div>
          <p className="mb-4 text-right text-sm font-bold text-[#0B2E17]">Total {m(poTotals({ lines, taxRate: parseFloat(f.taxRate) || 0 }).total)}</p>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setCreating(false)}>Cancel</button><button className={btnPrimary} onClick={create}>Save as draft</button></div>
        </Modal>
      )}

      {view && (
        <Modal title={view.id} wide onClose={() => { setViewId(null); setRecv(null); }}>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-[#0B2E17]">
            <Badge kind={KIND[poStage(view)]}>{poStage(view)}</Badge>
            <span>{supName(view.supplier)} - ordered {view.date}, expected {view.expected}</span>
          </div>
          <table className="mb-3 w-full text-sm text-[#0B2E17]">
            <thead><tr className="text-left text-xs uppercase text-[#4B6355]"><th className="py-1">Item</th><th className="py-1 text-right">Price</th><th className="py-1 text-right">Ordered</th><th className="py-1 text-right">Received</th><th className="py-1 text-right">Billed</th>{recv && <th className="py-1 text-right">Receive now</th>}</tr></thead>
            <tbody>
              {view.lines.map((l, i) => (
                <tr key={i} className="border-t border-[#E3F4E8]">
                  <td className="py-1.5">{l.desc}{l.material && <span className="text-xs text-[#00682A]"> ({l.material})</span>}</td>
                  <td className="py-1.5 text-right">{m(l.price)}</td>
                  <td className="py-1.5 text-right">{num(l.qty)}</td>
                  <td className="py-1.5 text-right">{num(l.received)}</td>
                  <td className="py-1.5 text-right">{num(l.billed)}</td>
                  {recv && <td className="py-1.5 text-right"><input type="number" min="0" max={l.qty - l.received} className={`${inputCls} w-24 text-right`} value={recv[i] ?? "0"} onChange={(e) => setRecv({ ...recv, [i]: e.target.value })} /></td>}
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mb-4 text-right text-sm font-bold text-[#0B2E17]">Order total {m(poTotals(view).total)}</p>
          <div className="flex flex-wrap gap-2">
            {view.status === "Draft" && <><button className={btnPrimary} onClick={() => send(view)}>Send to supplier</button><button className={btnGhost} onClick={() => removeDraft(view)}>Delete draft</button></>}
            {view.status === "Sent" && !recv && poStage(view) !== "Received" && <button className={btnPrimary} onClick={() => startReceive(view)}>Receive goods</button>}
            {recv && <><button className={btnPrimary} onClick={() => confirmReceive(view)}>Confirm receipt</button><button className={btnGhost} onClick={() => setRecv(null)}>Cancel</button></>}
            {view.status === "Sent" && view.lines.some((l) => l.received > l.billed) && !recv && <button className={btnGhost} onClick={() => makeBill(view)}>Create bill from received</button>}
            {view.status === "Sent" && !recv && <button className={btnGhost} onClick={() => cancel(view)}>Cancel order</button>}
          </div>
          <p className="mt-3 text-xs text-[#4B6355]">Receiving a stock item adds it to Production &gt; Raw Materials and updates its average cost.</p>
        </Modal>
      )}
    </main>
  );
}
