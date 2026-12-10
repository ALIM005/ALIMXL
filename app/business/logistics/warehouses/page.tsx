"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, num, td, th, tableWrap, useStore } from "../../production/ui";
import { ITEM_KEY, MOVE_KEY, WH_KEY, nextSeq, onHand, round2, seedItems, seedMoves, seedWarehouses } from "../data";
import type { Item, Move, Warehouse } from "../data";

export default function WarehousesPage() {
  const [whs, setWhs] = useStore<Warehouse[]>(WH_KEY, seedWarehouses);
  const [moves] = useStore<Move[]>(MOVE_KEY, seedMoves);
  const [items] = useStore<Item[]>(ITEM_KEY, seedItems);
  const [form, setForm] = useState({ name: "", address: "" });
  const [editing, setEditing] = useState<string | "new" | null>(null);

  const stockIn = (id: string) => round2(items.reduce((s, i) => s + onHand(moves, i.id, id), 0));
  const kinds = (id: string) => items.filter((i) => onHand(moves, i.id, id) > 0).length;

  const open = (w?: Warehouse) => {
    setForm(w ? { name: w.name, address: w.address } : { name: "", address: "" });
    setEditing(w ? w.id : "new");
  };

  const save = () => {
    if (!form.name.trim()) {
      window.alert("Enter a warehouse name.");
      return;
    }
    if (editing === "new") setWhs((p) => [...p, { id: nextSeq("WH", p.map((x) => x.id)), name: form.name.trim(), address: form.address.trim(), active: true }]);
    else setWhs((p) => p.map((x) => (x.id === editing ? { ...x, name: form.name.trim(), address: form.address.trim() } : x)));
    logActivity("Logistics", `Warehouse saved: ${form.name.trim()}`);
    setEditing(null);
  };

  const toggle = (w: Warehouse) => {
    if (w.active && stockIn(w.id) > 0) {
      window.alert("This warehouse still holds stock. Transfer it out before deactivating.");
      return;
    }
    setWhs((p) => p.map((x) => (x.id === w.id ? { ...x, active: !x.active } : x)));
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-5">
      <PageHead title="Warehouses" desc="Places where stock is kept. A warehouse that holds stock cannot be switched off." right={<button className={btnPrimary} onClick={() => open()}>+ New warehouse</button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3"><Stat label="Warehouses" value={whs.length} /><Stat label="Active" value={whs.filter((w) => w.active).length} /><Stat label="Units in stock" value={num(whs.reduce((s, w) => s + stockIn(w.id), 0))} /></div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Warehouse</th><th className={`${th} text-right`}>Item kinds</th><th className={`${th} text-right`}>Units</th><th className={th}>Status</th><th className={th} /></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {whs.map((w) => (
              <tr key={w.id}>
                <td className={td}><div className="font-semibold">{w.name}</div><div className="text-xs text-[#4B6355]">{w.id} - {w.address || "no address"}</div></td>
                <td className={`${td} text-right`}>{kinds(w.id)}</td>
                <td className={`${td} text-right`}>{num(stockIn(w.id))}</td>
                <td className={td}><Badge kind={w.active ? "ok" : "mute"}>{w.active ? "Active" : "Inactive"}</Badge></td>
                <td className={td}><div className="flex gap-2"><button className={btnGhost} onClick={() => open(w)}>Edit</button><button className={btnGhost} onClick={() => toggle(w)}>{w.active ? "Deactivate" : "Activate"}</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {whs.length === 0 && <Empty text="No warehouses." />}
      </div>

      {editing && (
        <Modal title={editing === "new" ? "New warehouse" : "Edit warehouse"} onClose={() => setEditing(null)}>
          <Field label="Name"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Address"><input className={inputCls} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button><button className={btnPrimary} onClick={save}>Save</button></div>
        </Modal>
      )}
    </main>
  );
}
