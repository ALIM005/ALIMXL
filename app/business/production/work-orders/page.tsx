"use client";

import { logActivity } from "../../support/activity";
import { useMemo, useState } from "react";
import { WO_KEY } from "../data";
import {
  Badge, Bar, Chip, Empty, Field, Modal, PageHead, Stat,
  btnGhost, btnPrimary, inDays, inputCls, nextId, num, td, th, tableWrap, today, useStore,
} from "../ui";
import type { Kind } from "../ui";

type Status = "Planned" | "Released" | "In Progress" | "Completed" | "Cancelled";

interface WorkOrder {
  id: string;
  product: string;
  line: string;
  qty: number;
  produced: number;
  scrap: number;
  due: string;
  status: Status;
}

const FLOW: Status[] = ["Planned", "Released", "In Progress", "Completed"];
const ACTION: Partial<Record<Status, string>> = { Planned: "Release", Released: "Start", "In Progress": "Complete" };
const KIND: Record<Status, Kind> = {
  Planned: "mute",
  Released: "warn",
  "In Progress": "info",
  Completed: "ok",
  Cancelled: "bad",
};

const seed = (): WorkOrder[] => [
  { id: "WO-1001", product: "Industrial Motor", line: "Assembly Line A", qty: 1200, produced: 1008, scrap: 14, due: inDays(2), status: "In Progress" },
  { id: "WO-1002", product: "Hydraulic Valve", line: "Packaging Line B", qty: 850, produced: 0, scrap: 0, due: inDays(5), status: "Released" },
  { id: "WO-1003", product: "Laser Module", line: "QC Line C", qty: 400, produced: 72, scrap: 6, due: inDays(-1), status: "In Progress" },
  { id: "WO-1004", product: "CNC Component", line: "Assembly Line D", qty: 1500, produced: 1500, scrap: 22, due: inDays(-3), status: "Completed" },
];

export default function WorkOrdersPage() {
  const [orders, setOrders] = useStore<WorkOrder[]>(WO_KEY, seed);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Status | "All">("All");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState({ product: "", line: "", qty: "", due: inDays(7) });
  const [logId, setLogId] = useState<string | null>(null);
  const [out, setOut] = useState({ produced: "", scrap: "" });

  const isLate = (o: WorkOrder) => o.due < today() && o.status !== "Completed" && o.status !== "Cancelled";

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return orders.filter(
      (o) => (filter === "All" || o.status === filter) && (!t || `${o.id} ${o.product} ${o.line}`.toLowerCase().includes(t)),
    );
  }, [orders, q, filter]);

  const stats = useMemo(() => {
    const live = orders.filter((o) => o.status !== "Cancelled");
    const planned = live.reduce((s, o) => s + o.qty, 0);
    const made = live.reduce((s, o) => s + Math.min(o.produced, o.qty), 0);
    return {
      open: orders.filter((o) => o.status !== "Completed" && o.status !== "Cancelled").length,
      running: orders.filter((o) => o.status === "In Progress").length,
      late: orders.filter(isLate).length,
      done: planned > 0 ? (made / planned) * 100 : 0,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [orders]);

  const advance = (id: string) =>
    setOrders((p) =>
      p.map((o) => {
        if (o.id !== id) return o;
        const i = FLOW.indexOf(o.status);
        return i >= 0 && i < FLOW.length - 1 ? { ...o, status: FLOW[i + 1] } : o;
      }),
    );

  const add = () => {
    const qty = Number(form.qty);
    if (!form.product.trim() || !(qty > 0)) return;
    setOrders((p) => [
      { id: nextId("WO", p.map((o) => o.id)), product: form.product.trim(), line: form.line.trim() || "-", qty, produced: 0, scrap: 0, due: form.due, status: "Planned" },
      ...p,
    ]);
    logActivity("Work Orders", `New work order: ${form.product.trim()} x ${qty}`);
    setForm({ product: "", line: "", qty: "", due: inDays(7) });
    setAdding(false);
  };

  const logOutput = () => {
    const a = Number(out.produced) || 0;
    const b = Number(out.scrap) || 0;
    if (a < 0 || b < 0 || (a === 0 && b === 0)) return;
    setOrders((p) => p.map((o) => (o.id === logId ? { ...o, produced: o.produced + a, scrap: o.scrap + b } : o)));
    logActivity("Work Orders", `${logId}: output +${a}, scrap +${b}`);
    setOut({ produced: "", scrap: "" });
    setLogId(null);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Work Orders"
        desc="Production orders from planned to completed: quantity, output, scrap and due date."
        right={<button className={btnPrimary} onClick={() => setAdding(true)}>+ New work order</button>}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Open orders" value={stats.open} />
        <Stat label="In progress" value={stats.running} />
        <Stat label="Overdue" value={stats.late} />
        <Stat label="Output vs plan" value={`${stats.done.toFixed(0)}%`} />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search order, product, line..." value={q} onChange={(e) => setQ(e.target.value)} />
        {(["All", ...FLOW, "Cancelled"] as const).map((s) => (
          <Chip key={s} active={filter === s} onClick={() => setFilter(s)}>{s}</Chip>
        ))}
      </div>

      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr>
              <th className={th}>Order</th><th className={th}>Product / line</th><th className={th}>Progress</th>
              <th className={th}>Scrap</th><th className={th}>Due</th><th className={th}>Status</th><th className={th}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {shown.map((o) => {
              const p = o.qty > 0 ? (o.produced / o.qty) * 100 : 0;
              const late = isLate(o);
              return (
                <tr key={o.id}>
                  <td className={`${td} font-bold text-[#00682A]`}>{o.id}</td>
                  <td className={td}>
                    <div className="font-semibold">{o.product}</div>
                    <div className="text-xs text-[#4B6355]">{o.line}</div>
                  </td>
                  <td className={`${td} min-w-[170px]`}>
                    <Bar value={p} kind={o.status === "Completed" ? "ok" : late ? "bad" : "info"} />
                    <div className="mt-1 text-xs text-[#4B6355]">{num(o.produced)} / {num(o.qty)} ({Math.min(p, 100).toFixed(0)}%)</div>
                  </td>
                  <td className={td}>{num(o.scrap)}</td>
                  <td className={td}>
                    {o.due}
                    {late && <div className="text-xs font-bold text-red-700">Overdue</div>}
                  </td>
                  <td className={td}><Badge kind={KIND[o.status]}>{o.status}</Badge></td>
                  <td className={td}>
                    <div className="flex flex-wrap gap-1.5">
                      {ACTION[o.status] && <button className={btnGhost} onClick={() => { logActivity("Work Orders", `${o.id}: ${ACTION[o.status]}`); advance(o.id); }}>{ACTION[o.status]}</button>}
                      {o.status === "In Progress" && <button className={btnGhost} onClick={() => setLogId(o.id)}>Log output</button>}
                      {o.status !== "Completed" && o.status !== "Cancelled" && (
                        <button className={btnGhost} onClick={() => { logActivity("Work Orders", `${o.id} cancelled`); setOrders((pr) => pr.map((x) => (x.id === o.id ? { ...x, status: "Cancelled" } : x))); }}>Cancel</button>
                      )}
                      {(o.status === "Planned" || o.status === "Cancelled") && (
                        <button className={btnGhost} onClick={() => window.confirm(`Delete ${o.id}?`) && (logActivity("Work Orders", `${o.id} deleted`), setOrders((pr) => pr.filter((x) => x.id !== o.id)))}>Delete</button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {shown.length === 0 && <Empty text="No work orders found." />}
      </div>

      {adding && (
        <Modal title="New work order" onClose={() => setAdding(false)}>
          <Field label="Product"><input className={inputCls} value={form.product} onChange={(e) => setForm({ ...form, product: e.target.value })} /></Field>
          <Field label="Line / work center"><input className={inputCls} value={form.line} onChange={(e) => setForm({ ...form, line: e.target.value })} /></Field>
          <Field label="Quantity"><input className={inputCls} type="number" min="1" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} /></Field>
          <Field label="Due date"><input className={inputCls} type="date" value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} /></Field>
          <button className={btnPrimary} onClick={add} disabled={!form.product.trim() || !(Number(form.qty) > 0)}>Create</button>
        </Modal>
      )}

      {logId && (
        <Modal title={`Log output - ${logId}`} onClose={() => setLogId(null)}>
          <Field label="Good units produced"><input className={inputCls} type="number" min="0" value={out.produced} onChange={(e) => setOut({ ...out, produced: e.target.value })} /></Field>
          <Field label="Scrap units"><input className={inputCls} type="number" min="0" value={out.scrap} onChange={(e) => setOut({ ...out, scrap: e.target.value })} /></Field>
          <button className={btnPrimary} onClick={logOutput}>Save</button>
        </Modal>
      )}
    </main>
  );
}
