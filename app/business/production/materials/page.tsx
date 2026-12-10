"use client";

import { logActivity } from "../../support/activity";
import { useMemo, useState } from "react";
import { MAT_KEY, seedMaterials } from "../data";
import type { Mat } from "../data";
import { Badge, Chip, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, num, td, th, tableWrap, useStore } from "../ui";
import type { Kind } from "../ui";

type Level = "Out of stock" | "Reorder" | "OK";
const level = (m: Mat): Level => (m.stock <= 0 ? "Out of stock" : m.stock <= m.reorder ? "Reorder" : "OK");
const KIND: Record<Level, Kind> = { "Out of stock": "bad", Reorder: "warn", OK: "ok" };
const blank = { name: "", unit: "kg", stock: "", reorder: "", dailyUse: "", unitCost: "", supplier: "" };

export default function MaterialsPage() {
  const [mats, setMats] = useStore<Mat[]>(MAT_KEY, seedMaterials);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<Level | "All">("All");
  const [adding, setAdding] = useState(false);
  const [form, setForm] = useState(blank);
  const [move, setMove] = useState<{ id: string; dir: 1 | -1 } | null>(null);
  const [amount, setAmount] = useState("");

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return mats.filter((m) => (filter === "All" || level(m) === filter) && (!t || `${m.id} ${m.name} ${m.supplier}`.toLowerCase().includes(t)));
  }, [mats, q, filter]);

  const value = mats.reduce((s, m) => s + m.stock * m.unitCost, 0);
  const target = move ? mats.find((m) => m.id === move.id) : undefined;
  const amt = Number(amount);
  const tooMuch = !!move && move.dir === -1 && !!target && amt > target.stock;

  const add = () => {
    if (!form.name.trim()) return;
    setMats((p) => [
      {
        id: nextId("RM", p.map((m) => m.id)),
        name: form.name.trim(),
        unit: form.unit.trim() || "pcs",
        stock: Number(form.stock) || 0,
        reorder: Number(form.reorder) || 0,
        dailyUse: Number(form.dailyUse) || 0,
        unitCost: Number(form.unitCost) || 0,
        supplier: form.supplier.trim() || "-",
      },
      ...p,
    ]);
    logActivity("Raw Materials", `New material: ${form.name.trim()}`);
    setForm(blank);
    setAdding(false);
  };

  const applyMove = () => {
    if (!move || !(amt > 0) || tooMuch) return;
    setMats((p) => p.map((m) => (m.id === move.id ? { ...m, stock: m.stock + move.dir * amt } : m)));
    logActivity("Raw Materials", `${target?.name ?? move.id}: ${move.dir === 1 ? "received" : "issued"} ${amt}`);
    setAmount("");
    setMove(null);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Raw Materials"
        desc="Stock, reorder point and days of cover for production inputs."
        right={<button className={btnPrimary} onClick={() => setAdding(true)}>+ New material</button>}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Materials" value={mats.length} />
        <Stat label="Need reorder" value={mats.filter((m) => level(m) === "Reorder").length} />
        <Stat label="Out of stock" value={mats.filter((m) => level(m) === "Out of stock").length} />
        <Stat label="Stock value" value={num(value)} sub="stock x unit cost" />
      </div>

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search material or supplier..." value={q} onChange={(e) => setQ(e.target.value)} />
        {(["All", "OK", "Reorder", "Out of stock"] as const).map((s) => (
          <Chip key={s} active={filter === s} onClick={() => setFilter(s)}>{s}</Chip>
        ))}
      </div>

      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr>
              <th className={th}>Material</th><th className={th}>Stock</th><th className={th}>Reorder at</th>
              <th className={th}>Days of cover</th><th className={th}>Supplier</th><th className={th}>Status</th><th className={th}>Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {shown.map((m) => {
              const cover = m.dailyUse > 0 ? m.stock / m.dailyUse : null;
              return (
                <tr key={m.id}>
                  <td className={td}>
                    <div className="font-semibold">{m.name}</div>
                    <div className="text-xs font-bold text-[#00682A]">{m.id}</div>
                  </td>
                  <td className={`${td} font-bold`}>{num(m.stock)} {m.unit}</td>
                  <td className={td}>{num(m.reorder)} {m.unit}</td>
                  <td className={td}>{cover === null ? "-" : `${cover.toFixed(1)} days`}</td>
                  <td className={td}>{m.supplier}</td>
                  <td className={td}><Badge kind={KIND[level(m)]}>{level(m)}</Badge></td>
                  <td className={td}>
                    <div className="flex flex-wrap gap-1.5">
                      <button className={btnGhost} onClick={() => setMove({ id: m.id, dir: 1 })}>Receive</button>
                      <button className={btnGhost} onClick={() => setMove({ id: m.id, dir: -1 })}>Issue</button>
                      <button className={btnGhost} onClick={() => window.confirm(`Delete ${m.name}?`) && (logActivity("Raw Materials", `${m.name} deleted`), setMats((p) => p.filter((x) => x.id !== m.id)))}>Delete</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {shown.length === 0 && <Empty text="No materials found." />}
      </div>

      {adding && (
        <Modal title="New material" onClose={() => setAdding(false)}>
          <Field label="Name"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Unit"><input className={inputCls} value={form.unit} onChange={(e) => setForm({ ...form, unit: e.target.value })} /></Field>
            <Field label="Unit cost"><input className={inputCls} type="number" min="0" value={form.unitCost} onChange={(e) => setForm({ ...form, unitCost: e.target.value })} /></Field>
            <Field label="Opening stock"><input className={inputCls} type="number" min="0" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></Field>
            <Field label="Reorder point"><input className={inputCls} type="number" min="0" value={form.reorder} onChange={(e) => setForm({ ...form, reorder: e.target.value })} /></Field>
          </div>
          <Field label="Daily usage"><input className={inputCls} type="number" min="0" value={form.dailyUse} onChange={(e) => setForm({ ...form, dailyUse: e.target.value })} /></Field>
          <Field label="Supplier"><input className={inputCls} value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} /></Field>
          <button className={btnPrimary} onClick={add} disabled={!form.name.trim()}>Add</button>
        </Modal>
      )}

      {move && target && (
        <Modal title={`${move.dir === 1 ? "Receive" : "Issue"} - ${target.name}`} onClose={() => setMove(null)}>
          <p className="mb-3 text-sm text-[#4B6355]">On hand: {num(target.stock)} {target.unit}</p>
          <Field label={`Quantity (${target.unit})`}>
            <input className={inputCls} type="number" min="0" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          {tooMuch && <p className="mb-3 text-xs font-bold text-red-700">Cannot issue more than the stock on hand.</p>}
          <button className={btnPrimary} onClick={applyMove} disabled={!(amt > 0) || tooMuch}>Confirm</button>
        </Modal>
      )}
    </main>
  );
}
