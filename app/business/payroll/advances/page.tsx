"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, td, th, tableWrap, today, useStore } from "../../production/ui";
import { SET_KEY, money, round2, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { STAFF_KEY, seedStaff } from "../../attendance/data";
import type { Staff } from "../../attendance/data";
import { ADV_KEY, PROFILE_KEY, seedAdvances, seedProfiles } from "../data";
import type { Advance, Profile } from "../data";

const blank = { staff: "", date: "", amount: "", installment: "", note: "" };

export default function AdvancesPage() {
  const [advances, setAdvances] = useStore<Advance[]>(ADV_KEY, seedAdvances);
  const [profiles] = useStore<Profile[]>(PROFILE_KEY, seedProfiles);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [form, setForm] = useState(blank);
  const [open, setOpen] = useState(false);
  const m = (n: number) => money(settings.currency, n);
  const nameOf = (id: string) => staff.find((s) => s.id === id)?.name ?? id;
  const left = (a: Advance) => round2(a.amount - a.recovered);

  const start = () => {
    setForm({ ...blank, staff: profiles[0]?.staff ?? "", date: today() });
    setOpen(true);
  };

  const save = () => {
    const amount = parseFloat(form.amount);
    const installment = parseFloat(form.installment);
    if (!form.staff || !(amount > 0) || !(installment > 0)) {
      window.alert("Enter the person, the amount and the monthly instalment.");
      return;
    }
    const n = advances.reduce((mx, a) => Math.max(mx, parseInt(a.id.split("-")[1] ?? "1000", 10) || 1000), 1000);
    const id = `ADV-${n + 1}`;
    setAdvances((p) => [...p, { id, staff: form.staff, date: form.date, amount, installment: Math.min(installment, amount), recovered: 0, note: form.note.trim() }]);
    logActivity("Payroll", `Advance given: ${nameOf(form.staff)} ${m(amount)}`);
    setOpen(false);
  };

  const remove = (a: Advance) => {
    if (a.recovered > 0) {
      window.alert("Part of this advance has already been recovered in a payroll run, so it cannot be deleted.");
      return;
    }
    if (window.confirm(`Delete advance ${a.id}? If it was already posted to Accounting, reverse that entry there.`)) {
      setAdvances((p) => p.filter((x) => x.id !== a.id));
      logActivity("Payroll", `Advance deleted: ${a.id}`);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Advances" desc="Salary advances recovered in monthly instalments through payroll runs." right={<button className={btnPrimary} onClick={start} disabled={profiles.length === 0}>+ New advance</button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Given" value={m(advances.reduce((s, a) => s + a.amount, 0))} />
        <Stat label="Recovered" value={m(advances.reduce((s, a) => s + a.recovered, 0))} />
        <Stat label="Outstanding" value={m(advances.reduce((s, a) => s + left(a), 0))} />
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Advance</th><th className={th}>Staff</th><th className={`${th} text-right`}>Amount</th><th className={`${th} text-right`}>Per month</th><th className={`${th} text-right`}>Left</th><th className={th}>Status</th><th className={th}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {advances.map((a) => (
              <tr key={a.id}>
                <td className={td}><div className="font-bold text-[#00682A]">{a.id}</div><div className="text-xs text-[#4B6355]">{a.date}{a.note ? ` - ${a.note}` : ""}</div></td>
                <td className={td}>{nameOf(a.staff)}</td>
                <td className={`${td} text-right`}>{m(a.amount)}</td>
                <td className={`${td} text-right`}>{m(a.installment)}</td>
                <td className={`${td} text-right font-semibold`}>{m(left(a))}</td>
                <td className={td}><Badge kind={left(a) <= 0 ? "ok" : a.recovered > 0 ? "warn" : "info"}>{left(a) <= 0 ? "Cleared" : a.recovered > 0 ? "Recovering" : "Open"}</Badge></td>
                <td className={td}><button className={btnGhost} onClick={() => remove(a)}>Delete</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {advances.length === 0 && <Empty text="No advances." />}
      </div>

      {open && (
        <Modal title="New advance" onClose={() => setOpen(false)}>
          <Field label="Person"><select className={inputCls} value={form.staff} onChange={(e) => setForm({ ...form, staff: e.target.value })}>{profiles.map((p) => <option key={p.staff} value={p.staff}>{nameOf(p.staff)}</option>)}</select></Field>
          <Field label="Date"><input type="date" className={inputCls} value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Amount"><input type="number" min="0" className={inputCls} value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></Field>
            <Field label="Recovered per month"><input type="number" min="0" className={inputCls} value={form.installment} onChange={(e) => setForm({ ...form, installment: e.target.value })} /></Field>
          </div>
          <Field label="Reason"><input className={inputCls} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setOpen(false)}>Cancel</button><button className={btnPrimary} onClick={save}>Save</button></div>
        </Modal>
      )}
    </main>
  );
}
