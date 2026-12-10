"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, PageHead, btnGhost, btnPrimary, inputCls, num, td, th, tableWrap, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { downloadCsv } from "../../reports/lib";
import { ITEM_KEY, MOVE_KEY, WH_KEY, nextSeq, onHand, receiveCost, round2, seedItems, seedMoves, seedWarehouses, stamp } from "../data";
import type { Item, Move, MoveType, Warehouse } from "../data";

type Mode = "Receipt" | "Issue" | "Transfer" | "Count";
const MODES: Mode[] = ["Receipt", "Issue", "Transfer", "Count"];
const TK: Record<MoveType, Kind> = { Receipt: "ok", Issue: "bad", "Transfer out": "warn", "Transfer in": "info", Adjustment: "mute" };

export default function MovementsPage() {
  const [items, setItems] = useStore<Item[]>(ITEM_KEY, seedItems);
  const [moves, setMoves] = useStore<Move[]>(MOVE_KEY, seedMoves);
  const [whs] = useStore<Warehouse[]>(WH_KEY, seedWarehouses);
  const active = whs.filter((w) => w.active);
  const [mode, setMode] = useState<Mode>("Receipt");
  const [item, setItem] = useState(items[0]?.id ?? "");
  const [wh, setWh] = useState(active[0]?.id ?? "");
  const [to, setTo] = useState(active[1]?.id ?? active[0]?.id ?? "");
  const [qty, setQty] = useState("");
  const [price, setPrice] = useState("");
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  const [fItem, setFItem] = useState("");
  const [fType, setFType] = useState("");
  const it = items.find((x) => x.id === item);
  const have = it ? onHand(moves, it.id, wh) : 0;
  const nameOf = (id: string) => items.find((x) => x.id === id)?.name ?? id;
  const whName = (id: string) => whs.find((w) => w.id === id)?.name ?? id;

  const rows = useMemo(() => [...moves].filter((x) => (!fItem || x.item === fItem) && (!fType || x.type === fType)).sort((a, b) => (a.at < b.at ? 1 : a.at > b.at ? -1 : a.id < b.id ? 1 : -1)).slice(0, 200), [moves, fItem, fType]);

  const post = () => {
    if (!it || !wh) return;
    const n = parseFloat(qty);
    if (!(n >= 0) || (mode !== "Count" && !(n > 0))) {
      window.alert(mode === "Count" ? "Enter the counted quantity." : "Enter a quantity above zero.");
      return;
    }
    const at = stamp();
    let seq = parseInt(nextSeq("MV", moves.map((x) => x.id)).split("-")[1], 10);
    const mk = (type: MoveType, w: string, q: number, cost: number, r: string): Move => ({ id: `MV-${seq++}`, at, item: it.id, wh: w, type, qty: q, unitCost: cost, ref: r, note: note.trim() });
    const out: Move[] = [];
    if (mode === "Receipt") {
      const p = price === "" ? it.cost : parseFloat(price);
      if (!(p >= 0)) return window.alert("Enter a valid unit cost.");
      const total = onHand(moves, it.id);
      setItems((x) => x.map((y) => (y.id === it.id ? { ...y, cost: receiveCost(total, y.cost, n, p) } : y)));
      out.push(mk("Receipt", wh, n, p, ref.trim()));
    } else if (mode === "Issue") {
      if (n > have) return window.alert(`Only ${num(have)} ${it.unit} in ${whName(wh)}.`);
      out.push(mk("Issue", wh, -n, it.cost, ref.trim()));
    } else if (mode === "Transfer") {
      if (wh === to) return window.alert("Choose two different warehouses.");
      if (n > have) return window.alert(`Only ${num(have)} ${it.unit} in ${whName(wh)}.`);
      const r = ref.trim() || `Transfer ${whName(wh)} to ${whName(to)}`;
      out.push(mk("Transfer out", wh, -n, it.cost, r), mk("Transfer in", to, n, it.cost, r));
    } else {
      const diff = round2(n - have);
      if (diff === 0) return window.alert("The count matches the system. Nothing to adjust.");
      out.push(mk("Adjustment", wh, diff, it.cost, ref.trim() || "Stock count"));
    }
    setMoves((p) => [...p, ...out]);
    logActivity("Logistics", `${mode}: ${it.name} ${mode === "Count" ? `counted ${n}` : n} at ${whName(wh)}`);
    setQty("");
    setNote("");
    setRef("");
  };

  const exportCsv = () => {
    const o: (string | number)[][] = [["ID", "Time", "Item", "Warehouse", "Type", "Quantity", "Unit cost", "Reference", "Note"]];
    for (const x of rows) o.push([x.id, x.at, nameOf(x.item), whName(x.wh), x.type, x.qty, x.unitCost, x.ref, x.note]);
    downloadCsv("stock-movements.csv", o);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Stock Movements" desc="Receive, issue, transfer and count stock. Every change is a permanent ledger line; mistakes are fixed with a counting adjustment." right={<button className={btnGhost} onClick={exportCsv}>Export CSV</button>} />
      <div className="mb-6 rounded-2xl border border-[#CFE5D5] bg-white p-4">
        <div className="mb-3 flex flex-wrap gap-2">{MODES.map((x) => <button key={x} className={mode === x ? btnPrimary : btnGhost} onClick={() => setMode(x)}>{x === "Count" ? "Stock count" : x}</button>)}</div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="Item"><select className={inputCls} value={item} onChange={(e) => setItem(e.target.value)}>{items.map((x) => <option key={x.id} value={x.id}>{x.name} ({x.sku})</option>)}</select></Field>
          <Field label={mode === "Transfer" ? "From warehouse" : "Warehouse"}><select className={inputCls} value={wh} onChange={(e) => setWh(e.target.value)}>{active.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></Field>
          {mode === "Transfer" && <Field label="To warehouse"><select className={inputCls} value={to} onChange={(e) => setTo(e.target.value)}>{active.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></Field>}
          <Field label={mode === "Count" ? `Counted quantity (system: ${num(have)})` : `Quantity${mode !== "Receipt" ? ` (available: ${num(have)})` : ""}`}><input type="number" min="0" className={inputCls} value={qty} onChange={(e) => setQty(e.target.value)} /></Field>
          {mode === "Receipt" && <Field label={`Unit cost (default ${it ? num(it.cost) : 0})`}><input type="number" min="0" className={inputCls} value={price} onChange={(e) => setPrice(e.target.value)} /></Field>}
          <Field label="Reference (PO, invoice, reason)"><input className={inputCls} value={ref} onChange={(e) => setRef(e.target.value)} /></Field>
          <Field label="Note"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} /></Field>
        </div>
        <button className={btnPrimary} onClick={post} disabled={!it || !wh}>Post {mode === "Count" ? "count" : mode.toLowerCase()}</button>
      </div>

      <div className="mb-3 flex flex-wrap gap-2">
        <select className={`${inputCls} w-auto`} value={fItem} onChange={(e) => setFItem(e.target.value)}><option value="">All items</option>{items.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
        <select className={`${inputCls} w-auto`} value={fType} onChange={(e) => setFType(e.target.value)}><option value="">All types</option>{["Receipt", "Issue", "Transfer out", "Transfer in", "Adjustment"].map((x) => <option key={x}>{x}</option>)}</select>
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Time</th><th className={th}>Item</th><th className={th}>Warehouse</th><th className={th}>Type</th><th className={`${th} text-right`}>Qty</th><th className={th}>Reference</th></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((x) => (
              <tr key={x.id}>
                <td className={td}><div className="text-xs">{x.at}</div><div className="text-xs font-bold text-[#00682A]">{x.id}</div></td>
                <td className={`${td} font-semibold`}>{nameOf(x.item)}</td>
                <td className={td}>{whName(x.wh)}</td>
                <td className={td}><Badge kind={TK[x.type]}>{x.type}</Badge></td>
                <td className={`${td} text-right font-bold ${x.qty < 0 ? "text-red-600" : "text-[#00682A]"}`}>{x.qty > 0 ? "+" : ""}{num(x.qty)}</td>
                <td className={td}>{x.ref || "-"}{x.note && <div className="text-xs text-[#4B6355]">{x.note}</div>}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No movements." />}
      </div>
    </main>
  );
}
