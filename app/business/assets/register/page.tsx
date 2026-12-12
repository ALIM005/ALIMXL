"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, td, th, tableWrap, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { downloadCsv } from "../../reports/lib";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { STAFF_KEY, seedStaff } from "../../attendance/data";
import type { Staff } from "../../attendance/data";
import { ASG_KEY, AST_KEY, CATEGORIES, FUNDING, accAt, custodianOf, disposalResult, nbvAt, schedule, seedAssets, seedAssignments } from "../data";
import type { AStatus, Asset, Assignment, Method } from "../data";

const SK: Record<AStatus, Kind> = { Active: "ok", "In repair": "warn", Disposed: "mute" };
const blank = { name: "", category: CATEGORIES[0], tag: "", location: "", purchase: "", cost: "", residual: "0", lifeYears: "5", method: "SL" as Method, status: "Active" as AStatus, warranty: "", serviceEvery: "0", funding: FUNDING[0], notes: "" };

export default function RegisterPage() {
  const [assets, setAssets] = useStore<Asset[]>(AST_KEY, seedAssets);
  const [asg] = useStore<Assignment[]>(ASG_KEY, seedAssignments);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const now = today();
  const month = now.slice(0, 7);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [detail, setDetail] = useState<string | null>(null);
  const [disposing, setDisposing] = useState<string | null>(null);
  const [disp, setDisp] = useState({ date: now, proceeds: "0", method: "Bank", kind: "Sold" as "Sold" | "Scrapped" });
  const m = (n: number) => money(settings.currency, n);
  const nameOf = (id: string) => staff.find((s) => s.id === id)?.name ?? "";

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return assets
      .filter((a) => (cat === "All" || a.category === cat) && (!t || `${a.id} ${a.name} ${a.tag} ${a.location}`.toLowerCase().includes(t)))
      .map((a) => ({ a, acc: a.disposal ? 0 : accAt(a, month), nbv: a.disposal ? 0 : nbvAt(a, month) }));
  }, [assets, q, cat, month]);

  const live = rows.filter((r) => !r.a.disposal);
  const open = (a?: Asset) => {
    setForm(a ? { name: a.name, category: a.category, tag: a.tag, location: a.location, purchase: a.purchase, cost: String(a.cost), residual: String(a.residual), lifeYears: String(a.lifeMonths / 12), method: a.method, status: a.status === "Disposed" ? "Active" : a.status, warranty: a.warranty, serviceEvery: String(a.serviceEvery), funding: a.funding, notes: a.notes } : { ...blank, purchase: now });
    setEditing(a ? a.id : "new");
  };

  const save = () => {
    const cost = parseFloat(form.cost);
    const residual = parseFloat(form.residual || "0");
    const life = Math.round(parseFloat(form.lifeYears) * 12);
    if (!form.name.trim() || !form.purchase || !(cost > 0) || !(residual >= 0) || residual >= cost || !(life >= 1)) {
      window.alert("Enter a name, purchase date, cost, a residual value below the cost and a useful life.");
      return;
    }
    const data = { name: form.name.trim(), category: form.category, tag: form.tag.trim(), location: form.location.trim(), purchase: form.purchase, cost, residual, lifeMonths: life, method: form.method, status: form.status, warranty: form.warranty, serviceEvery: Math.max(0, Math.round(parseFloat(form.serviceEvery || "0"))), funding: form.funding, notes: form.notes.trim() };
    if (editing === "new") {
      const id = nextId("AST", assets.map((a) => a.id));
      setAssets((p) => [...p, { id, disposal: null, ...data }]);
      logActivity("Assets", `Asset added: ${data.name}`);
    } else {
      const cur = assets.find((a) => a.id === editing);
      if (cur && (cur.cost !== cost || cur.purchase !== data.purchase || cur.lifeMonths !== life) && !window.confirm("Cost, date or life changed. Depreciation already posted to Accounting is not changed automatically. Continue?")) return;
      setAssets((p) => p.map((a) => (a.id === editing ? { ...a, ...data } : a)));
      logActivity("Assets", `Asset updated: ${data.name}`);
    }
    setEditing(null);
  };

  const dispose = () => {
    const a = assets.find((x) => x.id === disposing);
    const proceeds = disp.kind === "Scrapped" ? 0 : parseFloat(disp.proceeds || "0");
    if (!a || !(proceeds >= 0) || disp.date < a.purchase) {
      window.alert("Check the date and the proceeds.");
      return;
    }
    setAssets((p) => p.map((x) => (x.id === a.id ? { ...x, status: "Disposed" as AStatus, disposal: { date: disp.date, proceeds, method: disp.method, kind: disp.kind } } : x)));
    logActivity("Assets", `Asset ${disp.kind.toLowerCase()}: ${a.name}`);
    setDisposing(null);
  };

  const exportCsv = () => {
    const out: (string | number)[][] = [["ID", "Name", "Category", "Tag", "Location", "Purchase date", "Cost", "Residual", "Life (months)", "Method", "Accumulated depreciation", "Net book value", "Status", "Custodian"]];
    for (const { a, acc, nbv } of rows) out.push([a.id, a.name, a.category, a.tag, a.location, a.purchase, a.cost, a.residual, a.lifeMonths, a.method === "SL" ? "Straight-line" : "Double-declining", acc, nbv, a.status, nameOf(custodianOf(a.id, asg))]);
    downloadCsv(`asset-register-${now}.csv`, out);
  };

  const det = assets.find((a) => a.id === detail) ?? null;
  const dispAsset = assets.find((a) => a.id === disposing) ?? null;
  const set = (k: keyof typeof blank, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Asset Register" desc="Every asset with cost, accumulated depreciation and net book value as at this month." right={<div className="flex gap-2"><button className={btnGhost} onClick={exportCsv}>Export CSV</button><button className={btnPrimary} onClick={() => open()}>+ New asset</button></div>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Assets in use" value={live.length} />
        <Stat label="Total cost" value={m(live.reduce((s, r) => s + r.a.cost, 0))} />
        <Stat label="Accumulated depreciation" value={m(live.reduce((s, r) => s + r.acc, 0))} />
        <Stat label="Net book value" value={m(live.reduce((s, r) => s + r.nbv, 0))} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search name, tag or location..." value={q} onChange={(e) => setQ(e.target.value)} />
        {["All", ...CATEGORIES].map((x) => <Chip key={x} active={cat === x} onClick={() => setCat(x)}>{x}</Chip>)}
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Asset</th><th className={th}>Where / who</th><th className={`${th} text-right`}>Cost</th><th className={`${th} text-right`}>Net book value</th><th className={th}>Status</th><th className={th}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map(({ a, nbv }) => (
              <tr key={a.id}>
                <td className={td}><div className="font-semibold">{a.name}</div><div className="text-xs text-[#4B6355]"><span className="font-bold text-[#00682A]">{a.id}</span> - {a.category}{a.tag ? ` - ${a.tag}` : ""}</div></td>
                <td className={td}><div>{a.location || "-"}</div><div className="text-xs text-[#4B6355]">{nameOf(custodianOf(a.id, asg)) || "unassigned"}</div></td>
                <td className={`${td} text-right`}>{m(a.cost)}</td>
                <td className={`${td} text-right font-semibold`}>{a.disposal ? "-" : m(nbv)}</td>
                <td className={td}><Badge kind={SK[a.status]}>{a.status}</Badge></td>
                <td className={td}>
                  <div className="flex flex-wrap gap-2">
                    <button className={btnGhost} onClick={() => setDetail(a.id)}>Schedule</button>
                    {!a.disposal && <><button className={btnGhost} onClick={() => open(a)}>Edit</button><button className={btnGhost} onClick={() => { setDisp({ date: now, proceeds: "0", method: "Bank", kind: "Sold" }); setDisposing(a.id); }}>Dispose</button></>}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No assets match." />}
      </div>

      {editing && (
        <Modal title={editing === "new" ? "New asset" : "Edit asset"} wide onClose={() => setEditing(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Asset name"><input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Category"><select className={inputCls} value={form.category} onChange={(e) => set("category", e.target.value)}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Tag / serial number"><input className={inputCls} value={form.tag} onChange={(e) => set("tag", e.target.value)} /></Field>
            <Field label="Location"><input className={inputCls} value={form.location} onChange={(e) => set("location", e.target.value)} /></Field>
            <Field label="Purchase date (depreciation starts this month)"><input type="date" className={inputCls} value={form.purchase} onChange={(e) => set("purchase", e.target.value)} /></Field>
            <Field label="Cost"><input type="number" min="0" className={inputCls} value={form.cost} onChange={(e) => set("cost", e.target.value)} /></Field>
            <Field label="Residual (scrap) value"><input type="number" min="0" className={inputCls} value={form.residual} onChange={(e) => set("residual", e.target.value)} /></Field>
            <Field label="Useful life (years)"><input type="number" min="0.25" step="0.25" className={inputCls} value={form.lifeYears} onChange={(e) => set("lifeYears", e.target.value)} /></Field>
            <Field label="Depreciation method"><select className={inputCls} value={form.method} onChange={(e) => set("method", e.target.value)}><option value="SL">Straight-line</option><option value="DDB">Double-declining balance</option></select></Field>
            <Field label="Status"><select className={inputCls} value={form.status} onChange={(e) => set("status", e.target.value)}><option>Active</option><option>In repair</option></select></Field>
            <Field label="Warranty ends"><input type="date" className={inputCls} value={form.warranty} onChange={(e) => set("warranty", e.target.value)} /></Field>
            <Field label="Service every (days, 0 = none)"><input type="number" min="0" className={inputCls} value={form.serviceEvery} onChange={(e) => set("serviceEvery", e.target.value)} /></Field>
          </div>
          <Field label="How was it paid for? (used when posting to Accounting)"><select className={inputCls} value={form.funding} onChange={(e) => set("funding", e.target.value)}>{FUNDING.map((f) => <option key={f}>{f}</option>)}</select></Field>
          <Field label="Notes"><input className={inputCls} value={form.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button><button className={btnPrimary} onClick={save}>Save</button></div>
        </Modal>
      )}

      {det && (
        <Modal title={`${det.name} - depreciation`} wide onClose={() => setDetail(null)}>
          <p className="mb-3 text-sm text-[#4B6355]">{det.method === "SL" ? "Straight-line" : "Double-declining balance"} - cost {m(det.cost)}, residual {m(det.residual)}, life {det.lifeMonths} months, full month charged in the purchase month.</p>
          {(() => {
            const res = disposalResult(det);
            return res && det.disposal ? <p className="mb-3 rounded-xl bg-[#F2FAF5] p-3 text-sm text-[#0B2E17]">{det.disposal.kind} on {det.disposal.date} for {m(det.disposal.proceeds)}. Net book value {m(res.nbv)}, so {res.gain >= 0 ? "gain" : "loss"} of <b>{m(Math.abs(res.gain))}</b>.</p> : null;
          })()}
          <div className="max-h-[50vh] overflow-y-auto rounded-xl border border-[#CFE5D5]">
            <table className="w-full text-sm text-[#0B2E17]">
              <thead className="sticky top-0 bg-[#F2FAF5] text-left text-xs uppercase text-[#4B6355]"><tr><th className="p-2">Month</th><th className="p-2 text-right">Depreciation</th><th className="p-2 text-right">Accumulated</th><th className="p-2 text-right">Book value</th></tr></thead>
              <tbody>
                {schedule(det).map((r) => (
                  <tr key={r.month} className={`border-t border-[#E3F4E8] ${r.month === month ? "bg-[#F2FAF5] font-bold" : ""}`}>
                    <td className="p-2">{r.month}</td><td className="p-2 text-right">{m(r.dep)}</td><td className="p-2 text-right">{m(r.acc)}</td><td className="p-2 text-right">{m(r.nbv)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Modal>
      )}

      {dispAsset && (
        <Modal title={`Dispose ${dispAsset.name}`} onClose={() => setDisposing(null)}>
          <Field label="How"><select className={inputCls} value={disp.kind} onChange={(e) => setDisp({ ...disp, kind: e.target.value as "Sold" | "Scrapped" })}><option>Sold</option><option>Scrapped</option></select></Field>
          <Field label="Date"><input type="date" className={inputCls} value={disp.date} onChange={(e) => setDisp({ ...disp, date: e.target.value })} /></Field>
          {disp.kind === "Sold" && (
            <div className="grid grid-cols-2 gap-3">
              <Field label="Sale proceeds"><input type="number" min="0" className={inputCls} value={disp.proceeds} onChange={(e) => setDisp({ ...disp, proceeds: e.target.value })} /></Field>
              <Field label="Received in"><select className={inputCls} value={disp.method} onChange={(e) => setDisp({ ...disp, method: e.target.value })}><option>Bank</option><option>Cash</option></select></Field>
            </div>
          )}
          <p className="mb-3 text-xs text-[#4B6355]">Depreciation stops from the month of disposal. The gain or loss is posted to Accounting with the next &quot;Post to accounting&quot;. This cannot be undone here.</p>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setDisposing(null)}>Cancel</button><button className={btnPrimary} onClick={dispose}>Confirm disposal</button></div>
        </Modal>
      )}
    </main>
  );
}
