"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, num, td, th, tableWrap, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { AST_KEY, MNT_KEY, MNT_TYPES, daysBetween, nextService, seedAssets, seedMaintenance } from "../data";
import type { AStatus, Asset, Maintenance } from "../data";

export default function MaintenancePage() {
  const [assets, setAssets] = useStore<Asset[]>(AST_KEY, seedAssets);
  const [log, setLog] = useStore<Maintenance[]>(MNT_KEY, seedMaintenance);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const now = today();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ asset: "", type: "Preventive" as Maintenance["type"], date: now, cost: "0", by: "", hours: "0", note: "", repair: false });
  const m = (n: number) => money(settings.currency, n);
  const nameOf = (id: string) => assets.find((a) => a.id === id)?.name ?? id;

  const plan = useMemo(
    () => assets.filter((a) => !a.disposal).map((a) => {
      const due = nextService(a, log);
      const days = due ? daysBetween(now, due) : null;
      const status: { label: string; kind: Kind } = days === null ? { label: "No schedule", kind: "mute" } : days < 0 ? { label: `${-days} days overdue`, kind: "bad" } : days <= 14 ? { label: `due in ${days} days`, kind: "warn" } : { label: "On track", kind: "ok" };
      const last = log.filter((x) => x.asset === a.id).map((x) => x.date).sort().slice(-1)[0] ?? "-";
      return { a, due, status, last, cost: log.filter((x) => x.asset === a.id).reduce((s, x) => s + x.cost, 0), days };
    }),
    [assets, log, now],
  );

  const year = now.slice(0, 4);
  const stats = {
    overdue: plan.filter((p) => p.days !== null && p.days < 0).length,
    soon: plan.filter((p) => p.days !== null && p.days >= 0 && p.days <= 14).length,
    cost: log.filter((x) => x.date.startsWith(year)).reduce((s, x) => s + x.cost, 0),
    down: log.filter((x) => x.date.startsWith(year)).reduce((s, x) => s + x.hours, 0),
  };

  const start = (assetId?: string) => {
    setF({ asset: assetId ?? assets.find((a) => !a.disposal)?.id ?? "", type: "Preventive", date: now, cost: "0", by: "", hours: "0", note: "", repair: false });
    setOpen(true);
  };

  const save = () => {
    const cost = parseFloat(f.cost || "0");
    const hours = parseFloat(f.hours || "0");
    if (!f.asset || !(cost >= 0) || !(hours >= 0)) {
      window.alert("Choose an asset and enter valid cost and hours.");
      return;
    }
    const id = nextId("MT", log.map((x) => x.id));
    setLog((p) => [...p, { id, asset: f.asset, type: f.type, date: f.date, cost, by: f.by.trim(), hours, note: f.note.trim() }]);
    if (f.repair) setAssets((p) => p.map((a) => (a.id === f.asset ? { ...a, status: "In repair" as AStatus } : a)));
    logActivity("Assets", `Maintenance recorded: ${nameOf(f.asset)} (${f.type})`);
    setOpen(false);
  };

  const back = (a: Asset) => {
    setAssets((p) => p.map((x) => (x.id === a.id ? { ...x, status: "Active" as AStatus } : x)));
    logActivity("Assets", `Back in service: ${a.name}`);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Maintenance" desc="Service schedule from each asset's interval, plus a log of every service and repair with cost and downtime." right={<button className={btnPrimary} onClick={() => start()} disabled={assets.length === 0}>+ Record maintenance</button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Overdue services" value={stats.overdue} />
        <Stat label="Due in 14 days" value={stats.soon} />
        <Stat label={`Cost in ${year}`} value={m(stats.cost)} />
        <Stat label={`Downtime in ${year}`} value={`${num(stats.down)} h`} />
      </div>

      <h2 className="mb-2 text-base font-black text-[#0B2E17]">Service schedule</h2>
      <div className={`${tableWrap} mb-6`}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Asset</th><th className={th}>Last service</th><th className={th}>Next due</th><th className={th}>Status</th><th className={`${th} text-right`}>Maintenance cost</th><th className={th}>Actions</th></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {plan.map(({ a, due, status, last, cost }) => (
              <tr key={a.id}>
                <td className={td}><div className="font-semibold">{a.name}</div><div className="text-xs text-[#4B6355]">{a.id} - every {a.serviceEvery > 0 ? `${a.serviceEvery} days` : "n/a"}</div></td>
                <td className={td}>{last}</td>
                <td className={td}>{due || "-"}</td>
                <td className={td}><div className="flex flex-wrap gap-1"><Badge kind={status.kind}>{status.label}</Badge>{a.status === "In repair" && <Badge kind="warn">In repair</Badge>}</div></td>
                <td className={`${td} text-right`}>{m(cost)}</td>
                <td className={td}><div className="flex gap-2"><button className={btnGhost} onClick={() => start(a.id)}>Record</button>{a.status === "In repair" && <button className={btnGhost} onClick={() => back(a)}>Back in service</button>}</div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {plan.length === 0 && <Empty text="No assets." />}
      </div>

      <h2 className="mb-2 text-base font-black text-[#0B2E17]">Maintenance log</h2>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Date</th><th className={th}>Asset</th><th className={th}>Type</th><th className={th}>By</th><th className={`${th} text-right`}>Hours down</th><th className={`${th} text-right`}>Cost</th><th className={th} /></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {[...log].sort((a, b) => (a.date < b.date ? 1 : -1)).map((x) => (
              <tr key={x.id}>
                <td className={td}>{x.date}</td>
                <td className={td}>{nameOf(x.asset)}{x.note && <div className="text-xs text-[#4B6355]">{x.note}</div>}</td>
                <td className={td}><Badge kind={x.type === "Corrective" ? "warn" : "info"}>{x.type}</Badge></td>
                <td className={td}>{x.by || "-"}</td>
                <td className={`${td} text-right`}>{num(x.hours)}</td>
                <td className={`${td} text-right`}>{m(x.cost)}</td>
                <td className={td}><button className={btnGhost} onClick={() => window.confirm("Delete this record?") && setLog((p) => p.filter((z) => z.id !== x.id))}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {log.length === 0 && <Empty text="Nothing recorded yet." />}
      </div>
      <p className="mt-3 text-xs text-[#4B6355]">Maintenance cost is tracked here only. Record the payment in Accounting or as a Purchase bill so it reaches the books once.</p>

      {open && (
        <Modal title="Record maintenance" onClose={() => setOpen(false)}>
          <Field label="Asset"><select className={inputCls} value={f.asset} onChange={(e) => setF({ ...f, asset: e.target.value })}>{assets.filter((a) => !a.disposal).map((a) => <option key={a.id} value={a.id}>{a.name} ({a.id})</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Type"><select className={inputCls} value={f.type} onChange={(e) => setF({ ...f, type: e.target.value as Maintenance["type"] })}>{MNT_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Date"><input type="date" className={inputCls} value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
            <Field label="Cost"><input type="number" min="0" className={inputCls} value={f.cost} onChange={(e) => setF({ ...f, cost: e.target.value })} /></Field>
            <Field label="Hours out of service"><input type="number" min="0" className={inputCls} value={f.hours} onChange={(e) => setF({ ...f, hours: e.target.value })} /></Field>
          </div>
          <Field label="Done by (technician or vendor)"><input className={inputCls} value={f.by} onChange={(e) => setF({ ...f, by: e.target.value })} /></Field>
          <Field label="Note"><input className={inputCls} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></Field>
          <label className="mb-4 flex items-center gap-2 text-sm text-[#0B2E17]"><input type="checkbox" checked={f.repair} onChange={(e) => setF({ ...f, repair: e.target.checked })} /> The asset is now in repair</label>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setOpen(false)}>Cancel</button><button className={btnPrimary} onClick={save}>Save</button></div>
        </Modal>
      )}
    </main>
  );
}
