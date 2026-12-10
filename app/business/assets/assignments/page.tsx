"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, td, th, tableWrap, today, useStore } from "../../production/ui";
import { STAFF_KEY, seedStaff } from "../../attendance/data";
import type { Staff } from "../../attendance/data";
import { ASG_KEY, AST_KEY, custodianOf, seedAssets, seedAssignments } from "../data";
import type { Asset, Assignment } from "../data";

export default function AssignmentsPage() {
  const [assets] = useStore<Asset[]>(AST_KEY, seedAssets);
  const [asg, setAsg] = useStore<Assignment[]>(ASG_KEY, seedAssignments);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const now = today();
  const [target, setTarget] = useState<string | null>(null);
  const [history, setHistory] = useState<string | null>(null);
  const [f, setF] = useState({ staff: "", date: now, note: "" });
  const nameOf = (id: string) => staff.find((s) => s.id === id)?.name ?? id;
  const live = assets.filter((a) => !a.disposal);
  const assigned = live.filter((a) => custodianOf(a.id, asg));

  const assign = () => {
    const a = assets.find((x) => x.id === target);
    if (!a || !f.staff) {
      window.alert("Choose a person.");
      return;
    }
    const cur = asg.find((x) => x.asset === a.id && !x.to);
    if (cur && f.date < cur.from) {
      window.alert("The date is before the current assignment started.");
      return;
    }
    const id = nextId("AG", asg.map((x) => x.id));
    setAsg((p) => [...p.map((x) => (x.asset === a.id && !x.to ? { ...x, to: f.date } : x)), { id, asset: a.id, staff: f.staff, from: f.date, to: "", note: f.note.trim() }]);
    logActivity("Assets", `${a.name} assigned to ${nameOf(f.staff)}`);
    setTarget(null);
  };

  const giveBack = (a: Asset) => {
    if (!window.confirm(`Mark ${a.name} as returned today?`)) return;
    setAsg((p) => p.map((x) => (x.asset === a.id && !x.to ? { ...x, to: now } : x)));
    logActivity("Assets", `${a.name} returned`);
  };

  const hist = asg.filter((x) => x.asset === history).sort((a, b) => (a.from < b.from ? 1 : -1));

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Assignments" desc="Who holds each asset. Every hand-over is kept as a dated history." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Assets in use" value={live.length} />
        <Stat label="Assigned" value={assigned.length} />
        <Stat label="Unassigned" value={live.length - assigned.length} />
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Asset</th><th className={th}>Held by</th><th className={th}>Since</th><th className={th}>Actions</th></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {live.map((a) => {
              const cur = asg.find((x) => x.asset === a.id && !x.to);
              return (
                <tr key={a.id}>
                  <td className={td}><div className="font-semibold">{a.name}</div><div className="text-xs text-[#4B6355]">{a.id}{a.tag ? ` - ${a.tag}` : ""}</div></td>
                  <td className={td}>{cur ? nameOf(cur.staff) : <Badge kind="mute">Unassigned</Badge>}</td>
                  <td className={td}>{cur?.from ?? "-"}</td>
                  <td className={td}>
                    <div className="flex flex-wrap gap-2">
                      <button className={btnGhost} onClick={() => { setF({ staff: staff[0]?.id ?? "", date: now, note: "" }); setTarget(a.id); }}>{cur ? "Transfer" : "Assign"}</button>
                      {cur && <button className={btnGhost} onClick={() => giveBack(a)}>Return</button>}
                      <button className={btnGhost} onClick={() => setHistory(a.id)}>History</button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {live.length === 0 && <Empty text="No assets." />}
      </div>

      {target && (
        <Modal title="Assign asset" onClose={() => setTarget(null)}>
          <Field label="Person"><select className={inputCls} value={f.staff} onChange={(e) => setF({ ...f, staff: e.target.value })}>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
          <Field label="Note (condition, accessories)"><input className={inputCls} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setTarget(null)}>Cancel</button><button className={btnPrimary} onClick={assign}>Save</button></div>
        </Modal>
      )}

      {history && (
        <Modal title="Assignment history" onClose={() => setHistory(null)}>
          {hist.length === 0 ? <Empty text="Never assigned." /> : (
            <ul className="space-y-2 text-sm text-[#0B2E17]">
              {hist.map((x) => <li key={x.id} className="rounded-xl border border-[#E3F4E8] p-2"><b>{nameOf(x.staff)}</b> - {x.from} to {x.to || "now"}{x.note && <span className="text-xs text-[#4B6355]"> ({x.note})</span>}</li>)}
            </ul>
          )}
        </Modal>
      )}
    </main>
  );
}
