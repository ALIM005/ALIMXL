"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, num, td, th, tableWrap, useStore } from "../../production/ui";
import { MAT_KEY, seedMaterials } from "../../production/data";
import type { Mat } from "../../production/data";
import { downloadCsv } from "../../reports/lib";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { ITEM_KEY, MOVE_KEY, WH_KEY, nextSeq, onHand, round2, seedItems, seedMoves, seedWarehouses, stamp } from "../data";
import type { Item, Move, Warehouse } from "../data";

const blank = { sku: "", name: "", unit: "pcs", barcode: "", reorder: "0", cost: "0" };

export default function StockPage() {
  const [items, setItems] = useStore<Item[]>(ITEM_KEY, seedItems);
  const [moves, setMoves] = useStore<Move[]>(MOVE_KEY, seedMoves);
  const [whs] = useStore<Warehouse[]>(WH_KEY, seedWarehouses);
  const [mats] = useStore<Mat[]>(MAT_KEY, seedMaterials);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("All");
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [importing, setImporting] = useState(false);
  const [importWh, setImportWh] = useState("");
  const m = (n: number) => money(settings.currency, n);
  const active = whs.filter((w) => w.active);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return items
      .filter((i) => !t || `${i.sku} ${i.name} ${i.barcode}`.toLowerCase().includes(t))
      .map((i) => {
        const total = onHand(moves, i.id);
        const state = total <= 0 ? "Out" : total <= i.reorder ? "Low" : "OK";
        return { i, total, state, value: round2(total * i.cost) };
      })
      .filter((r) => filter === "All" || r.state === filter);
  }, [items, moves, q, filter]);

  const open = (i?: Item) => {
    setForm(i ? { sku: i.sku, name: i.name, unit: i.unit, barcode: i.barcode, reorder: String(i.reorder), cost: String(i.cost) } : blank);
    setEditing(i ? i.id : "new");
  };

  const save = () => {
    const reorder = parseFloat(form.reorder || "0");
    const cost = parseFloat(form.cost || "0");
    const sku = form.sku.trim();
    if (!sku || !form.name.trim() || !(reorder >= 0) || !(cost >= 0)) {
      window.alert("Enter a SKU, a name, and valid numbers.");
      return;
    }
    if (items.some((x) => x.id !== editing && (x.sku.toLowerCase() === sku.toLowerCase() || (form.barcode.trim() && x.barcode === form.barcode.trim())))) {
      window.alert("Another item already uses this SKU or barcode.");
      return;
    }
    const data = { sku, name: form.name.trim(), unit: form.unit.trim() || "pcs", barcode: form.barcode.trim(), reorder, cost };
    if (editing === "new") setItems((p) => [...p, { id: nextSeq("ITM", p.map((x) => x.id)), active: true, ...data }]);
    else setItems((p) => p.map((x) => (x.id === editing ? { ...x, ...data } : x)));
    logActivity("Logistics", `Item saved: ${data.name}`);
    setEditing(null);
  };

  const remove = (i: Item) => {
    if (moves.some((x) => x.item === i.id)) {
      window.alert("This item has stock movements. The ledger is permanent, so it cannot be deleted. Edit it or set the reorder level instead.");
      return;
    }
    if (window.confirm(`Delete ${i.name}?`)) setItems((p) => p.filter((x) => x.id !== i.id));
  };

  const importMats = () => {
    if (!importWh) return;
    const fresh = mats.filter((x) => !items.some((i) => i.sku === x.id));
    if (fresh.length === 0) {
      window.alert("All raw materials are already items.");
      return;
    }
    const newItems: Item[] = [];
    const newMoves: Move[] = [];
    let idn = items.reduce((mx, i) => Math.max(mx, parseInt(i.id.split("-")[1] ?? "1000", 10) || 1000), 1000);
    let mvn = moves.reduce((mx, i) => Math.max(mx, parseInt(i.id.split("-")[1] ?? "1000", 10) || 1000), 1000);
    for (const x of fresh) {
      idn += 1;
      const id = `ITM-${idn}`;
      newItems.push({ id, sku: x.id, name: x.name, unit: x.unit, barcode: "", reorder: x.reorder, cost: x.unitCost, active: true });
      if (x.stock > 0) {
        mvn += 1;
        newMoves.push({ id: `MV-${mvn}`, at: stamp(), item: id, wh: importWh, type: "Receipt", qty: x.stock, unitCost: x.unitCost, ref: "Imported from Production", note: "" });
      }
    }
    setItems((p) => [...p, ...newItems]);
    setMoves((p) => [...p, ...newMoves]);
    logActivity("Logistics", `Imported ${fresh.length} raw materials as items`);
    setImporting(false);
  };

  const exportCsv = () => {
    const out: (string | number)[][] = [["SKU", "Name", "Unit", "Barcode", ...active.map((w) => w.name), "Total", "Reorder level", "Unit cost", "Value", "Status"]];
    for (const r of rows) out.push([r.i.sku, r.i.name, r.i.unit, r.i.barcode, ...active.map((w) => onHand(moves, r.i.id, w.id)), r.total, r.i.reorder, r.i.cost, r.value, r.state]);
    downloadCsv("stock-on-hand.csv", out);
  };

  const kind = { Out: "bad", Low: "warn", OK: "ok" } as const;
  const set = (k: keyof typeof blank, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Live Stock" desc="On-hand quantity per warehouse from the movement ledger, with reorder alerts and stock value at average cost." right={<div className="flex gap-2"><button className={btnGhost} onClick={exportCsv}>Export CSV</button><button className={btnGhost} onClick={() => { setImportWh(active[0]?.id ?? ""); setImporting(true); }}>Import raw materials</button><button className={btnPrimary} onClick={() => open()}>+ New item</button></div>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Items" value={items.length} />
        <Stat label="Stock value" value={m(rows.reduce((s, r) => s + r.value, 0))} sub="at average cost" />
        <Stat label="Low stock" value={rows.filter((r) => r.state === "Low").length} />
        <Stat label="Out of stock" value={rows.filter((r) => r.state === "Out").length} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search SKU, name or barcode..." value={q} onChange={(e) => setQ(e.target.value)} />
        {["All", "OK", "Low", "Out"].map((x) => <Chip key={x} active={filter === x} onClick={() => setFilter(x)}>{x}</Chip>)}
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Item</th>{active.map((w) => <th key={w.id} className={`${th} text-right`}>{w.name}</th>)}<th className={`${th} text-right`}>Total</th><th className={`${th} text-right`}>Value</th><th className={th}>Status</th><th className={th} /></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map(({ i, total, state, value }) => (
              <tr key={i.id}>
                <td className={td}><div className="font-semibold">{i.name}</div><div className="text-xs text-[#4B6355]">{i.sku}{i.barcode ? ` - ${i.barcode}` : ""} - reorder at {num(i.reorder)}</div></td>
                {active.map((w) => <td key={w.id} className={`${td} text-right`}>{num(onHand(moves, i.id, w.id))}</td>)}
                <td className={`${td} text-right font-bold`}>{num(total)} {i.unit}</td>
                <td className={`${td} text-right`}>{m(value)}</td>
                <td className={td}><Badge kind={kind[state as keyof typeof kind]}>{state}</Badge></td>
                <td className={td}><div className="flex gap-2"><button className={btnGhost} onClick={() => open(i)}>Edit</button><button className={btnGhost} onClick={() => remove(i)}>Delete</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No items match." />}
      </div>

      {editing && (
        <Modal title={editing === "new" ? "New item" : "Edit item"} onClose={() => setEditing(null)}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="SKU"><input className={inputCls} value={form.sku} onChange={(e) => set("sku", e.target.value)} /></Field>
            <Field label="Unit"><input className={inputCls} value={form.unit} onChange={(e) => set("unit", e.target.value)} /></Field>
          </div>
          <Field label="Name"><input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} /></Field>
          <Field label="Barcode (EAN, UPC or QR text)"><input className={inputCls} value={form.barcode} onChange={(e) => set("barcode", e.target.value)} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Reorder level"><input type="number" min="0" className={inputCls} value={form.reorder} onChange={(e) => set("reorder", e.target.value)} /></Field>
            <Field label="Unit cost"><input type="number" min="0" className={inputCls} value={form.cost} onChange={(e) => set("cost", e.target.value)} /></Field>
          </div>
          <p className="mb-3 text-xs text-[#4B6355]">Unit cost updates itself as a weighted average when you receive stock at a new price.</p>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button><button className={btnPrimary} onClick={save}>Save</button></div>
        </Modal>
      )}

      {importing && (
        <Modal title="Import raw materials" onClose={() => setImporting(false)}>
          <p className="mb-3 text-sm text-[#4B6355]">Creates an item for each Production raw material not yet here, with an opening receipt of its current stock. It is a one-time copy; the two stock lists are not linked afterwards.</p>
          <Field label="Store the opening stock in"><select className={inputCls} value={importWh} onChange={(e) => setImportWh(e.target.value)}>{active.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></Field>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setImporting(false)}>Cancel</button><button className={btnPrimary} onClick={importMats}>Import</button></div>
        </Modal>
      )}
    </main>
  );
}
