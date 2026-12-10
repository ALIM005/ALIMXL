"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, num, td, th, tableWrap, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { printStyle } from "../../reports/lib";
import { CUS_KEY, INV_KEY, seedCustomers, seedInvoices } from "../../sales/data";
import type { Customer, Invoice } from "../../sales/data";
import { STAFF_KEY, seedStaff } from "../../attendance/data";
import type { Staff } from "../../attendance/data";
import { AST_KEY, seedAssets } from "../../assets/data";
import type { Asset } from "../../assets/data";
import { CCFG_KEY, MSG_KEY, linkFor, seedConfig, seedMessages, toE164 } from "../../communication/data";
import type { CommConfig, CommMsg } from "../../communication/data";
import { DLV_KEY, ITEM_KEY, MOVE_KEY, WH_KEY, isFinal, nextDoc, nextSeq, onHand, seedDeliveries, seedItems, seedMoves, seedWarehouses, stamp } from "../data";
import type { DLine, DStatus, Delivery, Item, Move, Warehouse } from "../data";

const SK: Record<DStatus, Kind> = { Pending: "mute", Dispatched: "info", "In transit": "info", Delivered: "ok", Failed: "bad", Returned: "warn", Cancelled: "mute" };
const FILTERS: ("All" | "Active" | DStatus)[] = ["Active", "All", "Pending", "Dispatched", "In transit", "Delivered", "Failed", "Returned"];

export default function DeliveriesPage() {
  const [dls, setDls] = useStore<Delivery[]>(DLV_KEY, seedDeliveries);
  const [items] = useStore<Item[]>(ITEM_KEY, seedItems);
  const [moves, setMoves] = useStore<Move[]>(MOVE_KEY, seedMoves);
  const [whs] = useStore<Warehouse[]>(WH_KEY, seedWarehouses);
  const [customers] = useStore<Customer[]>(CUS_KEY, seedCustomers);
  const [invoices] = useStore<Invoice[]>(INV_KEY, seedInvoices);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [assets] = useStore<Asset[]>(AST_KEY, seedAssets);
  const [, setMsgs] = useStore<CommMsg[]>(MSG_KEY, seedMessages);
  const [ccfg] = useStore<CommConfig>(CCFG_KEY, seedConfig);
  const now = today();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("Active");
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [viewId, setViewId] = useState<string | null>(null);
  const [f, setF] = useState({ customer: "", name: "", phone: "", address: "", invoice: "", wh: "", driver: "", vehicle: "", eta: now });
  const [lines, setLines] = useState<DLine[]>([]);
  const [pickItem, setPickItem] = useState("");
  const [pickQty, setPickQty] = useState("1");
  const [recv, setRecv] = useState({ receiver: "", pod: "" });
  const [reason, setReason] = useState("");
  const itemName = (id: string) => items.find((x) => x.id === id)?.name ?? id;
  const whName = (id: string) => whs.find((w) => w.id === id)?.name ?? id;
  const staffName = (id: string) => staff.find((s) => s.id === id)?.name ?? "";
  const vehicles = assets.filter((a) => a.category === "Vehicle" && !a.disposal);
  const active = whs.filter((w) => w.active);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return dls.filter((d) => (filter === "All" || (filter === "Active" ? !isFinal(d.status) : d.status === filter)) && (!t || `${d.id} ${d.name} ${d.invoice} ${d.address}`.toLowerCase().includes(t))).sort((a, b) => (a.id < b.id ? 1 : -1));
  }, [dls, filter, q]);

  const month = now.slice(0, 7);
  const stats = {
    active: dls.filter((d) => !isFinal(d.status) && d.status !== "Failed").length,
    late: dls.filter((d) => !isFinal(d.status) && d.eta < now).length,
    pending: dls.filter((d) => d.status === "Pending").length,
    done: dls.filter((d) => d.status === "Delivered" && d.events.some((e) => e.status === "Delivered" && e.at.startsWith(month))).length,
  };

  const startNew = () => {
    setF({ customer: "", name: "", phone: "", address: "", invoice: "", wh: active[0]?.id ?? "", driver: "", vehicle: "", eta: now });
    setLines([]);
    setPickItem(items[0]?.id ?? "");
    setPickQty("1");
    setCreating(true);
  };

  const pickCustomer = (id: string) => {
    const c = customers.find((x) => x.id === id);
    setF((p) => ({ ...p, customer: id, invoice: "", name: c ? c.name : p.name, phone: c ? c.phone : p.phone, address: c ? c.address : p.address }));
  };

  const addLine = () => {
    const n = parseFloat(pickQty);
    if (!pickItem || !(n > 0)) return;
    setLines((p) => (p.some((l) => l.item === pickItem) ? p.map((l) => (l.item === pickItem ? { ...l, qty: l.qty + n } : l)) : [...p, { item: pickItem, qty: n }]));
  };

  const create = () => {
    if (!f.name.trim() || !f.address.trim() || !f.wh || lines.length === 0) {
      window.alert("Enter the customer name, address, warehouse and at least one item.");
      return;
    }
    const id = nextDoc("DL", dls.map((d) => d.id));
    setDls((p) => [...p, { id, customer: f.customer, name: f.name.trim(), phone: f.phone.trim(), address: f.address.trim(), invoice: f.invoice, wh: f.wh, lines, driver: f.driver, vehicle: f.vehicle, eta: f.eta, status: "Pending", receiver: "", pod: "", events: [{ at: stamp(), status: "Created", note: "" }] }]);
    logActivity("Logistics", `Delivery created: ${id}`);
    setCreating(false);
  };

  const view = dls.find((d) => d.id === viewId) ?? null;

  const change = (d: Delivery, status: DStatus, note: string, extra: Partial<Delivery> = {}) => {
    setDls((p) => p.map((x) => (x.id === d.id ? { ...x, ...extra, status, events: [...x.events, { at: stamp(), status, note }] } : x)));
    logActivity("Logistics", `${d.id}: ${status}`);
  };

  const dispatch = (d: Delivery) => {
    for (const l of d.lines) {
      const have = onHand(moves, l.item, d.wh);
      if (l.qty > have) {
        window.alert(`${itemName(l.item)}: only ${num(have)} in ${whName(d.wh)}, but ${num(l.qty)} needed.`);
        return;
      }
    }
    let seq = parseInt(nextSeq("MV", moves.map((x) => x.id)).split("-")[1], 10);
    const at = stamp();
    setMoves((p) => [...p, ...d.lines.map((l): Move => ({ id: `MV-${seq++}`, at, item: l.item, wh: d.wh, type: "Issue", qty: -l.qty, unitCost: items.find((x) => x.id === l.item)?.cost ?? 0, ref: d.id, note: "Delivery dispatched" }))]);
    change(d, "Dispatched", "Stock issued");
  };

  const returnStock = (d: Delivery) => {
    let seq = parseInt(nextSeq("MV", moves.map((x) => x.id)).split("-")[1], 10);
    const at = stamp();
    setMoves((p) => [...p, ...d.lines.map((l): Move => ({ id: `MV-${seq++}`, at, item: l.item, wh: d.wh, type: "Receipt", qty: l.qty, unitCost: items.find((x) => x.id === l.item)?.cost ?? 0, ref: `Return ${d.id}`, note: "Returned to stock" }))]);
    change(d, "Returned", "Stock received back");
  };

  const delivered = (d: Delivery) => {
    if (!recv.receiver.trim()) {
      window.alert("Enter the name of the person who received the goods.");
      return;
    }
    change(d, "Delivered", recv.pod.trim(), { receiver: recv.receiver.trim(), pod: recv.pod.trim() });
    setRecv({ receiver: "", pod: "" });
  };

  const failed = (d: Delivery) => {
    if (!reason.trim()) {
      window.alert("Write why the delivery failed.");
      return;
    }
    change(d, "Failed", reason.trim());
    setReason("");
  };

  const notify = (d: Delivery, channel: "SMS" | "WhatsApp") => {
    const phone = toE164(d.phone, ccfg.countryCode);
    if (!phone) {
      window.alert("This delivery has no valid phone number.");
      return;
    }
    const text = `Hello ${d.name}, your delivery ${d.id} is ${d.status.toLowerCase()}. Expected on ${d.eta}.`;
    const link = linkFor(channel, phone, "", text);
    if (channel === "WhatsApp") window.open(link, "_blank", "noopener");
    else window.location.href = link;
    setMsgs((p) => [...p, { id: nextSeq("MSG", p.map((x) => x.id)), channel, direction: "out", contact: d.customer ? `cus:${d.customer}` : "", name: d.name, address: phone, subject: "", body: text, status: "Handed off", at: stamp(), segments: channel === "SMS" ? 1 : 0, campaign: d.id }]);
  };

  const custInvoices = invoices.filter((i) => i.customer === f.customer && i.state === "Sent");

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Deliveries" desc="Dispatch from a warehouse, follow each shipment, record proof of delivery and return failed ones to stock." right={<button className={btnPrimary} onClick={startNew} disabled={items.length === 0}>+ New delivery</button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="On the way or waiting" value={stats.active} />
        <Stat label="Late" value={stats.late} sub="past expected date" />
        <Stat label="Not yet dispatched" value={stats.pending} />
        <Stat label="Delivered this month" value={stats.done} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search delivery, customer or invoice..." value={q} onChange={(e) => setQ(e.target.value)} />
        {FILTERS.map((x) => <Chip key={x} active={filter === x} onClick={() => setFilter(x)}>{x}</Chip>)}
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Delivery</th><th className={th}>To</th><th className={th}>Driver / vehicle</th><th className={th}>Expected</th><th className={th}>Status</th><th className={th} /></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((d) => (
              <tr key={d.id}>
                <td className={td}><div className="font-bold text-[#00682A]">{d.id}</div><div className="text-xs text-[#4B6355]">{d.invoice || "no invoice"} - {whName(d.wh)}</div></td>
                <td className={td}><div className="font-semibold">{d.name}</div><div className="text-xs text-[#4B6355]">{d.address}</div></td>
                <td className={td}>{staffName(d.driver) || "-"}<div className="text-xs text-[#4B6355]">{assets.find((a) => a.id === d.vehicle)?.name ?? ""}</div></td>
                <td className={td}>{d.eta}{!isFinal(d.status) && d.eta < now && <div className="text-xs font-bold text-red-600">late</div>}</td>
                <td className={td}><Badge kind={SK[d.status]}>{d.status}</Badge></td>
                <td className={td}><button className={btnGhost} onClick={() => { setRecv({ receiver: "", pod: "" }); setReason(""); setViewId(d.id); }}>Open</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No deliveries match." />}
      </div>

      {creating && (
        <Modal title="New delivery" wide onClose={() => setCreating(false)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Customer (from Sales)"><select className={inputCls} value={f.customer} onChange={(e) => pickCustomer(e.target.value)}><option value="">Someone else</option>{customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>
            <Field label="Invoice"><select className={inputCls} value={f.invoice} onChange={(e) => setF({ ...f, invoice: e.target.value })}><option value="">None</option>{custInvoices.map((i) => <option key={i.id} value={i.id}>{i.id}</option>)}</select></Field>
            <Field label="Receiver name"><input className={inputCls} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Phone"><input className={inputCls} value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
            <Field label="Delivery address"><input className={inputCls} value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
            <Field label="Ship from"><select className={inputCls} value={f.wh} onChange={(e) => setF({ ...f, wh: e.target.value })}>{active.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></Field>
            <Field label="Driver"><select className={inputCls} value={f.driver} onChange={(e) => setF({ ...f, driver: e.target.value })}><option value="">Not assigned</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
            <Field label="Vehicle (from Assets)"><select className={inputCls} value={f.vehicle} onChange={(e) => setF({ ...f, vehicle: e.target.value })}><option value="">Not assigned</option>{vehicles.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}</select></Field>
            <Field label="Expected delivery date"><input type="date" className={inputCls} value={f.eta} onChange={(e) => setF({ ...f, eta: e.target.value })} /></Field>
          </div>
          <div className="mb-3 rounded-xl border border-[#CFE5D5] p-3">
            <div className="flex flex-wrap gap-2">
              <select className={`${inputCls} w-auto flex-1`} value={pickItem} onChange={(e) => setPickItem(e.target.value)}>{items.map((x) => <option key={x.id} value={x.id}>{x.name} ({num(onHand(moves, x.id, f.wh))} available)</option>)}</select>
              <input type="number" min="0" className={`${inputCls} w-24`} value={pickQty} onChange={(e) => setPickQty(e.target.value)} />
              <button className={btnGhost} onClick={addLine}>Add</button>
            </div>
            {lines.map((l) => <div key={l.item} className="mt-2 flex items-center justify-between text-sm text-[#0B2E17]"><span>{itemName(l.item)} x {num(l.qty)}</span><button className={btnGhost} onClick={() => setLines((p) => p.filter((x) => x.item !== l.item))}>Remove</button></div>)}
          </div>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setCreating(false)}>Cancel</button><button className={btnPrimary} onClick={create}>Save as pending</button></div>
        </Modal>
      )}

      {view && (
        <Modal title={view.id} wide onClose={() => setViewId(null)}>
          <style>{printStyle}</style>
          <div id="report-print" className="text-sm text-[#0B2E17]">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[#CFE5D5] pb-2"><div><p className="text-lg font-black">Delivery note {view.id}</p><p className="text-xs text-[#4B6355]">{view.invoice ? `Invoice ${view.invoice} - ` : ""}from {whName(view.wh)}</p></div><Badge kind={SK[view.status]}>{view.status}</Badge></div>
            <p className="mb-1"><b>{view.name}</b> {view.phone && `- ${view.phone}`}</p>
            <p className="mb-3 text-xs text-[#4B6355]">{view.address} - expected {view.eta}{view.driver ? ` - driver ${staffName(view.driver)}` : ""}{view.vehicle ? ` - ${assets.find((a) => a.id === view.vehicle)?.name ?? ""}` : ""}</p>
            <table className="mb-3 w-full">
              <thead><tr className="text-left text-xs uppercase text-[#4B6355]"><th className="py-1">Item</th><th className="py-1 text-right">Quantity</th>{view.status === "Pending" && <th className="py-1 text-right">Available</th>}</tr></thead>
              <tbody>{view.lines.map((l) => <tr key={l.item} className="border-t border-[#E3F4E8]"><td className="py-1.5">{itemName(l.item)}</td><td className="py-1.5 text-right">{num(l.qty)}</td>{view.status === "Pending" && <td className={`py-1.5 text-right ${onHand(moves, l.item, view.wh) < l.qty ? "font-bold text-red-600" : ""}`}>{num(onHand(moves, l.item, view.wh))}</td>}</tr>)}</tbody>
            </table>
            {view.receiver && <p className="mb-3">Received by <b>{view.receiver}</b>{view.pod ? ` - ${view.pod}` : ""}</p>}
            <p className="mb-1 text-xs font-bold uppercase text-[#4B6355]">Timeline</p>
            <ul className="mb-3 space-y-1 text-xs">{view.events.map((e, i) => <li key={i}><b>{e.status}</b> - {e.at}{e.note ? ` - ${e.note}` : ""}</li>)}</ul>
            <div className="hidden grid-cols-2 gap-6 pt-10 text-xs print:grid"><div className="border-t border-black pt-1">Driver signature</div><div className="border-t border-black pt-1">Receiver signature</div></div>
          </div>
          <div className="no-print">
            {(view.status === "Dispatched" || view.status === "In transit") && (
              <div className="mb-3 grid gap-2 sm:grid-cols-2">
                <div className="rounded-xl bg-[#F2FAF5] p-3"><p className="mb-2 text-xs font-bold uppercase text-[#4B6355]">Proof of delivery</p><input className={`${inputCls} mb-2`} placeholder="Received by" value={recv.receiver} onChange={(e) => setRecv({ ...recv, receiver: e.target.value })} /><input className={`${inputCls} mb-2`} placeholder="Note (optional)" value={recv.pod} onChange={(e) => setRecv({ ...recv, pod: e.target.value })} /><button className={btnPrimary} onClick={() => delivered(view)}>Mark delivered</button></div>
                <div className="rounded-xl bg-[#FFF4F2] p-3"><p className="mb-2 text-xs font-bold uppercase text-[#4B6355]">Delivery failed</p><input className={`${inputCls} mb-2`} placeholder="Reason" value={reason} onChange={(e) => setReason(e.target.value)} /><button className={btnGhost} onClick={() => failed(view)}>Mark failed</button></div>
              </div>
            )}
            <div className="flex flex-wrap gap-2">
              {view.status === "Pending" && <><button className={btnPrimary} onClick={() => dispatch(view)}>Dispatch and issue stock</button><button className={btnGhost} onClick={() => window.confirm("Cancel this delivery?") && change(view, "Cancelled", "")}>Cancel</button></>}
              {view.status === "Dispatched" && <button className={btnGhost} onClick={() => change(view, "In transit", "")}>Mark in transit</button>}
              {view.status === "Failed" && <><button className={btnGhost} onClick={() => change(view, "In transit", "Retry")}>Retry delivery</button><button className={btnPrimary} onClick={() => returnStock(view)}>Return stock to warehouse</button></>}
              {!isFinal(view.status) && <><button className={btnGhost} onClick={() => notify(view, "SMS")}>Notify by SMS</button><button className={btnGhost} onClick={() => notify(view, "WhatsApp")}>Notify by WhatsApp</button></>}
              <button className={btnGhost} onClick={() => window.print()}>Print delivery note</button>
            </div>
          </div>
        </Modal>
      )}
    </main>
  );
}
