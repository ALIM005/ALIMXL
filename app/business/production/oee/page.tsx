"use client";

import { logActivity } from "../../support/activity";
import { useMemo, useState } from "react";
import { OEE_KEY } from "../data";
import { Badge, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, pct, td, th, tableWrap, today, useStore } from "../ui";
import type { Kind } from "../ui";

interface Rec {
  id: string;
  date: string;
  machine: string;
  shift: "A" | "B" | "C";
  planned: number;
  down: number;
  cycle: number;
  total: number;
  reject: number;
}

const seed = (): Rec[] => [
  { id: "OEE-1001", date: today(), machine: "CNC Router 01", shift: "A", planned: 480, down: 35, cycle: 30, total: 780, reject: 12 },
  { id: "OEE-1002", date: today(), machine: "Hydraulic Press", shift: "A", planned: 480, down: 90, cycle: 45, total: 400, reject: 25 },
  { id: "OEE-1003", date: today(), machine: "Packaging Line B", shift: "B", planned: 480, down: 20, cycle: 20, total: 1300, reject: 18 },
];

const parts = (r: Pick<Rec, "planned" | "down" | "cycle" | "total" | "reject">) => {
  const run = Math.max(0, r.planned - r.down);
  const ideal = (r.cycle * r.total) / 60;
  const effIdeal = Math.min(ideal, run);
  const good = Math.max(0, r.total - r.reject);
  const a = r.planned > 0 ? run / r.planned : 0;
  const p = run > 0 ? effIdeal / run : 0;
  const q = r.total > 0 ? good / r.total : 0;
  return { run, effIdeal, good, a, p, q, oee: a * p * q };
};

const kindOf = (v: number): Kind => (v >= 0.85 ? "ok" : v >= 0.6 ? "warn" : "bad");
const blank = { date: today(), machine: "", shift: "A", planned: "480", down: "", cycle: "", total: "", reject: "" };

export default function OeePage() {
  const [recs, setRecs] = useStore<Rec[]>(OEE_KEY, seed);
  const [adding, setAdding] = useState(false);
  const [f, setF] = useState(blank);

  const draft = {
    planned: Number(f.planned) || 0,
    down: Number(f.down) || 0,
    cycle: Number(f.cycle) || 0,
    total: Number(f.total) || 0,
    reject: Number(f.reject) || 0,
  };
  const preview = parts(draft);
  const valid =
    f.machine.trim() !== "" && draft.planned > 0 && draft.down >= 0 && draft.down <= draft.planned && draft.cycle > 0 && draft.total >= 0 && draft.reject >= 0 && draft.reject <= draft.total;

  const agg = useMemo(() => {
    let planned = 0, run = 0, ideal = 0, total = 0, good = 0;
    for (const r of recs) {
      const x = parts(r);
      planned += r.planned;
      run += x.run;
      ideal += x.effIdeal;
      total += r.total;
      good += x.good;
    }
    const a = planned > 0 ? run / planned : 0;
    const p = run > 0 ? ideal / run : 0;
    const q = total > 0 ? good / total : 0;
    return { a, p, q, oee: a * p * q };
  }, [recs]);

  const save = () => {
    if (!valid) return;
    setRecs((p) => [{ id: nextId("OEE", p.map((r) => r.id)), date: f.date, machine: f.machine.trim(), shift: f.shift as Rec["shift"], ...draft }, ...p]);
    logActivity("OEE", `Shift record: ${f.machine.trim()} (${f.date})`);
    setF(blank);
    setAdding(false);
  };

  const num = (k: keyof typeof blank, label: string) => (
    <Field label={label}>
      <input className={inputCls} type="number" min="0" value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} />
    </Field>
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="OEE & KPI"
        desc="Overall Equipment Effectiveness = Availability x Performance x Quality (ISO 22400-2), calculated from shift records."
        right={<button className={btnPrimary} onClick={() => setAdding(true)}>+ Add shift record</button>}
      />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="OEE" value={pct(agg.oee)} sub="all records combined" />
        <Stat label="Availability" value={pct(agg.a)} sub="run time / planned time" />
        <Stat label="Performance" value={pct(agg.p)} sub="ideal output time / run time" />
        <Stat label="Quality" value={pct(agg.q)} sub="good units / total units" />
      </div>

      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr>
              <th className={th}>Date</th><th className={th}>Machine</th><th className={th}>Shift</th><th className={th}>Availability</th>
              <th className={th}>Performance</th><th className={th}>Quality</th><th className={th}>OEE</th><th className={th} />
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {recs.map((r) => {
              const x = parts(r);
              return (
                <tr key={r.id}>
                  <td className={td}>{r.date}</td>
                  <td className={`${td} font-semibold`}>{r.machine}</td>
                  <td className={td}>{r.shift}</td>
                  <td className={td}>{pct(x.a)}</td>
                  <td className={td}>{pct(x.p)}</td>
                  <td className={td}>{pct(x.q)}</td>
                  <td className={td}><Badge kind={kindOf(x.oee)}>{pct(x.oee)}</Badge></td>
                  <td className={td}>
                    <button className={btnGhost} onClick={() => window.confirm("Delete this record?") && (logActivity("OEE", `${r.machine} record deleted`), setRecs((p) => p.filter((y) => y.id !== r.id)))}>Delete</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {recs.length === 0 && <Empty text="No shift records yet." />}
      </div>
      <p className="mt-3 text-xs text-[#4B6355]">
        Colour bands: 85% and above green, 60 to 85% amber, below 60% red. Performance is capped at 100% when output exceeds the ideal rate.
      </p>

      {adding && (
        <Modal title="Shift record" onClose={() => setAdding(false)}>
          <Field label="Machine / line"><input className={inputCls} value={f.machine} onChange={(e) => setF({ ...f, machine: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date"><input className={inputCls} type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Shift">
              <select className={inputCls} value={f.shift} onChange={(e) => setF({ ...f, shift: e.target.value })}>
                <option>A</option><option>B</option><option>C</option>
              </select>
            </Field>
            {num("planned", "Planned time (min)")}
            {num("down", "Downtime (min)")}
            {num("cycle", "Ideal cycle (sec/unit)")}
            {num("total", "Total units")}
            {num("reject", "Rejected units")}
          </div>
          <div className="mb-3 rounded-xl bg-[#F2FAF5] p-3 text-sm text-[#0B2E17]">
            A {pct(preview.a)} x P {pct(preview.p)} x Q {pct(preview.q)} = <b>OEE {pct(preview.oee)}</b>
          </div>
          {f.down !== "" && draft.down > draft.planned && <p className="mb-2 text-xs font-bold text-red-700">Downtime cannot exceed planned time.</p>}
          {draft.reject > draft.total && <p className="mb-2 text-xs font-bold text-red-700">Rejects cannot exceed total units.</p>}
          <button className={btnPrimary} onClick={save} disabled={!valid}>Save record</button>
        </Modal>
      )}
    </main>
  );
}
