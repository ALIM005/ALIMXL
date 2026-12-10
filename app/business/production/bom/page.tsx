"use client";

import { logActivity } from "../../support/activity";
import { useState } from "react";
import { BOM_KEY, MAT_KEY, seedBom, seedMaterials } from "../data";
import type { Bom, Mat } from "../data";
import { Badge, Empty, Field, Modal, PageHead, btnGhost, btnPrimary, inputCls, nextId, num, useStore } from "../ui";

export default function BomPage() {
  const [boms, setBoms] = useStore<Bom[]>(BOM_KEY, seedBom);
  const [mats] = useStore<Mat[]>(MAT_KEY, seedMaterials);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [lineFor, setLineFor] = useState<string | null>(null);
  const [line, setLine] = useState({ mat: "", qty: "" });

  const byId = (id: string) => mats.find((m) => m.id === id);

  const calc = (b: Bom) => {
    let cost = 0;
    let max = Infinity;
    let limit = "";
    for (const l of b.lines) {
      const m = byId(l.mat);
      if (!m || l.qty <= 0) continue;
      cost += m.unitCost * l.qty;
      const can = Math.floor(m.stock / l.qty);
      if (can < max) {
        max = can;
        limit = m.name;
      }
    }
    return { cost, max: Number.isFinite(max) ? max : 0, limit };
  };

  const addBom = () => {
    if (!name.trim()) return;
    setBoms((p) => [...p, { id: nextId("BOM", p.map((b) => b.id)), product: name.trim(), lines: [] }]);
    logActivity("BOM", `New BOM: ${name.trim()}`);
    setName("");
    setAdding(false);
  };

  const addLine = () => {
    const qty = Number(line.qty);
    if (!lineFor || !line.mat || !(qty > 0)) return;
    setBoms((p) =>
      p.map((b) => {
        if (b.id !== lineFor) return b;
        const has = b.lines.some((l) => l.mat === line.mat);
        return { ...b, lines: has ? b.lines.map((l) => (l.mat === line.mat ? { ...l, qty } : l)) : [...b.lines, { mat: line.mat, qty }] };
      }),
    );
    logActivity("BOM", `${lineFor}: component ${line.mat} x ${qty}`);
    setLine({ mat: "", qty: "" });
    setLineFor(null);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Bill of Materials"
        desc="Components needed to make one unit, with cost roll-up and how many units current stock can build."
        right={<button className={btnPrimary} onClick={() => setAdding(true)}>+ New BOM</button>}
      />

      {boms.length === 0 && <Empty text="No bills of materials yet." />}

      <div className="grid gap-4 lg:grid-cols-2">
        {boms.map((b) => {
          const c = calc(b);
          return (
            <section key={b.id} className="rounded-2xl border border-[#CFE5D5] bg-white p-4">
              <div className="mb-3 flex items-start justify-between gap-2">
                <div>
                  <h2 className="text-lg font-black text-[#0B2E17]">{b.product}</h2>
                  <p className="text-xs font-bold text-[#00682A]">{b.id}</p>
                </div>
                <Badge kind={b.lines.length === 0 ? "mute" : c.max > 0 ? "ok" : "bad"}>
                  {b.lines.length === 0 ? "No components" : `Can build ${num(c.max)}`}
                </Badge>
              </div>

              {b.lines.length > 0 && (
                <table className="mb-3 w-full text-sm text-[#0B2E17]">
                  <thead>
                    <tr className="text-left text-xs uppercase tracking-wider text-[#4B6355]">
                      <th className="py-1.5">Component</th><th className="py-1.5">Per unit</th><th className="py-1.5">Cost</th><th className="py-1.5">In stock</th><th />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E3F4E8]">
                    {b.lines.map((l) => {
                      const m = byId(l.mat);
                      return (
                        <tr key={l.mat}>
                          <td className="py-1.5 font-semibold">{m ? m.name : `${l.mat} (removed)`}</td>
                          <td className="py-1.5">{num(l.qty)} {m?.unit}</td>
                          <td className="py-1.5">{m ? num(m.unitCost * l.qty) : "-"}</td>
                          <td className={`py-1.5 ${m && m.stock < l.qty ? "font-bold text-red-700" : ""}`}>{m ? `${num(m.stock)} ${m.unit}` : "-"}</td>
                          <td className="py-1.5 text-right">
                            <button className="text-xs font-bold text-red-700" onClick={() => setBoms((p) => p.map((x) => (x.id === b.id ? { ...x, lines: x.lines.filter((y) => y.mat !== l.mat) } : x)))}>
                              Remove
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E3F4E8] pt-3">
                <div className="text-sm text-[#35523F]">
                  Material cost per unit: <b className="text-[#0B2E17]">{num(c.cost)}</b>
                  {c.limit && <span className="ml-2 text-xs text-[#4B6355]">Limited by {c.limit}</span>}
                </div>
                <div className="flex gap-1.5">
                  <button className={btnGhost} onClick={() => setLineFor(b.id)}>+ Component</button>
                  <button className={btnGhost} onClick={() => window.confirm(`Delete ${b.product} BOM?`) && (logActivity("BOM", `${b.product} BOM deleted`), setBoms((p) => p.filter((x) => x.id !== b.id)))}>Delete</button>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      {adding && (
        <Modal title="New bill of materials" onClose={() => setAdding(false)}>
          <Field label="Finished product"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <button className={btnPrimary} onClick={addBom} disabled={!name.trim()}>Create</button>
        </Modal>
      )}

      {lineFor && (
        <Modal title="Add component" onClose={() => setLineFor(null)}>
          <Field label="Material">
            <select className={inputCls} value={line.mat} onChange={(e) => setLine({ ...line, mat: e.target.value })}>
              <option value="">Select material</option>
              {mats.map((m) => (
                <option key={m.id} value={m.id}>{m.name} ({m.unit})</option>
              ))}
            </select>
          </Field>
          <Field label="Quantity per unit">
            <input className={inputCls} type="number" min="0" step="any" value={line.qty} onChange={(e) => setLine({ ...line, qty: e.target.value })} />
          </Field>
          <button className={btnPrimary} onClick={addLine} disabled={!line.mat || !(Number(line.qty) > 0)}>Add</button>
        </Modal>
      )}
    </main>
  );
}
