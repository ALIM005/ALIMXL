"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, btnGhost, btnPrimary, inputCls, nextId, td, th, tableWrap, useStore } from "../../production/ui";
import { CURRENCIES, SET_KEY, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { TAX_KEY, seedTaxCodes } from "../data";
import type { TaxCode } from "../data";

export default function TaxPage() {
  const [settings, setSettings] = useStore<Settings>(SET_KEY, seedSettings);
  const [codes, setCodes] = useStore<TaxCode[]>(TAX_KEY, seedTaxCodes);
  const [cur, setCur] = useState(settings.currency);
  const [terms, setTerms] = useState(String(settings.termsDays));
  const [form, setForm] = useState({ name: "", rate: "0" });
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const def = codes.find((c) => c.def);
  const mismatch = def && def.rate !== settings.taxRate;

  const saveBasics = () => {
    const t = parseInt(terms, 10);
    if (!(t >= 0 && t <= 365)) return window.alert("Payment terms must be between 0 and 365 days.");
    if (cur !== settings.currency && !window.confirm(`Change the currency from ${settings.currency} to ${cur}? Existing amounts are not converted. Only the label changes everywhere.`)) return;
    setSettings((s) => ({ ...s, currency: cur, termsDays: t }));
    logActivity("Settings", `Currency ${cur}, payment terms ${t} days`);
  };

  const open = (c?: TaxCode) => {
    setForm(c ? { name: c.name, rate: String(c.rate) } : { name: "", rate: "0" });
    setEditing(c ? c.id : "new");
  };

  const syncDefault = (rate: number) => setSettings((s) => ({ ...s, taxRate: rate }));

  const save = () => {
    const rate = parseFloat(form.rate);
    if (!form.name.trim() || !(rate >= 0 && rate <= 100)) return window.alert("Enter a name and a rate between 0 and 100.");
    if (codes.some((c) => c.id !== editing && c.name.toLowerCase() === form.name.trim().toLowerCase())) return window.alert("Another tax code has this name.");
    if (editing === "new") setCodes((p) => [...p, { id: nextId("TX", p.map((x) => x.id)), name: form.name.trim(), rate, active: true, def: p.length === 0 }]);
    else {
      setCodes((p) => p.map((x) => (x.id === editing ? { ...x, name: form.name.trim(), rate } : x)));
      if (def && def.id === editing) syncDefault(rate);
    }
    logActivity("Settings", `Tax code saved: ${form.name.trim()} ${rate}%`);
    setEditing(null);
  };

  const makeDefault = (c: TaxCode) => {
    if (!c.active) return window.alert("Activate the code first.");
    setCodes((p) => p.map((x) => ({ ...x, def: x.id === c.id })));
    syncDefault(c.rate);
    logActivity("Settings", `Default tax set to ${c.name} ${c.rate}%`);
  };

  const toggle = (c: TaxCode) => {
    if (c.def && c.active) return window.alert("Make another code the default before turning this one off.");
    setCodes((p) => p.map((x) => (x.id === c.id ? { ...x, active: !x.active } : x)));
  };

  const remove = (c: TaxCode) => {
    if (c.def) return window.alert("The default code cannot be deleted.");
    if (window.confirm(`Delete ${c.name}?`)) setCodes((p) => p.filter((x) => x.id !== c.id));
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-5">
      <PageHead title="Tax and Currency" desc="One currency for the whole business, the tax codes you use, and the default tax and payment terms for new documents." />
      <div className="mb-5 grid gap-3 rounded-2xl border border-[#CFE5D5] bg-white p-4 sm:grid-cols-3">
        <Field label="Currency"><select className={inputCls} value={cur} onChange={(e) => setCur(e.target.value)}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
        <Field label="Payment terms (days)"><input type="number" min="0" max="365" className={inputCls} value={terms} onChange={(e) => setTerms(e.target.value)} /></Field>
        <div className="flex items-end"><button className={`${btnPrimary} mb-3`} onClick={saveBasics} disabled={cur === settings.currency && terms === String(settings.termsDays)}>Save</button></div>
      </div>
      <p className="mb-4 text-xs text-[#4B6355]">The default tax code sets the tax on new quotations and invoices. Documents already created keep the rate they were made with.</p>
      {mismatch && <p className="mb-4 flex flex-wrap items-center gap-3 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">New documents currently use {settings.taxRate}%, but your default code is {def?.name} at {def?.rate}%. <button className={btnGhost} onClick={() => def && syncDefault(def.rate)}>Use {def?.rate}%</button></p>}
      <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-black text-[#0B2E17]">Tax codes</h2><button className={btnPrimary} onClick={() => open()}>+ New tax code</button></div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Name</th><th className={`${th} text-right`}>Rate</th><th className={th}>Status</th><th className={th} /></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {codes.map((c) => (
              <tr key={c.id}>
                <td className={`${td} font-semibold`}>{c.name}</td>
                <td className={`${td} text-right`}>{c.rate}%</td>
                <td className={td}>{c.def && <Badge kind="ok">Default</Badge>} {!c.active && <Badge kind="mute">Inactive</Badge>}</td>
                <td className={td}><div className="flex flex-wrap gap-2"><button className={btnGhost} onClick={() => open(c)}>Edit</button>{!c.def && <button className={btnGhost} onClick={() => makeDefault(c)}>Make default</button>}<button className={btnGhost} onClick={() => toggle(c)}>{c.active ? "Deactivate" : "Activate"}</button><button className={btnGhost} onClick={() => remove(c)}>Delete</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {codes.length === 0 && <Empty text="No tax codes." />}
      </div>
      <p className="mt-3 text-xs text-[#4B6355]">The 15% code is a sample. Use the rates that apply to your business.</p>

      {editing && (
        <Modal title={editing === "new" ? "New tax code" : "Edit tax code"} onClose={() => setEditing(null)}>
          <Field label="Name"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Rate (%)"><input type="number" min="0" max="100" step="0.01" className={inputCls} value={form.rate} onChange={(e) => setForm({ ...form, rate: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button><button className={btnPrimary} onClick={save}>Save</button></div>
        </Modal>
      )}
    </main>
  );
}
