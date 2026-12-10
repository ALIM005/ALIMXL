"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, td, th, tableWrap, useStore } from "../../production/ui";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { STAFF_KEY, seedStaff } from "../../attendance/data";
import type { Staff } from "../../attendance/data";
import { PROFILE_KEY, seedProfiles } from "../data";
import type { Allowance, Profile } from "../data";

const blank = { staff: "", basic: "", otMultiplier: "2", pf: false, taxable: false, start: "" };

export default function ProfilesPage() {
  const [profiles, setProfiles] = useStore<Profile[]>(PROFILE_KEY, seedProfiles);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [form, setForm] = useState(blank);
  const [allow, setAllow] = useState<{ name: string; amount: string }[]>([]);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const m = (n: number) => money(settings.currency, n);
  const nameOf = (id: string) => staff.find((s) => s.id === id)?.name ?? id;

  const fixed = (p: Profile) => p.basic + p.allowances.reduce((s, a) => s + a.amount, 0);
  const free = useMemo(() => staff.filter((s) => s.active && !profiles.some((p) => p.staff === s.id)), [staff, profiles]);

  const open = (p?: Profile) => {
    if (p) {
      setForm({ staff: p.staff, basic: String(p.basic), otMultiplier: String(p.otMultiplier), pf: p.pf, taxable: p.taxable, start: p.start });
      setAllow(p.allowances.map((a) => ({ name: a.name, amount: String(a.amount) })));
    } else {
      setForm({ ...blank, staff: free[0]?.id ?? "" });
      setAllow([]);
    }
    setEditing(p ? p.staff : "new");
  };

  const save = () => {
    const basic = parseFloat(form.basic);
    const ot = parseFloat(form.otMultiplier);
    if (!form.staff || !(basic >= 0) || !(ot >= 0)) {
      window.alert("Choose a person and enter a valid basic salary.");
      return;
    }
    const allowances: Allowance[] = allow.map((a) => ({ name: a.name.trim(), amount: parseFloat(a.amount) || 0 })).filter((a) => a.name && a.amount > 0);
    const data: Profile = { staff: form.staff, basic, allowances, otMultiplier: ot, pf: form.pf, taxable: form.taxable, start: form.start };
    if (editing === "new") setProfiles((p) => [...p, data]);
    else setProfiles((p) => p.map((x) => (x.staff === editing ? data : x)));
    logActivity("Payroll", `Pay profile saved: ${nameOf(form.staff)}`);
    setEditing(null);
  };

  const remove = (p: Profile) => {
    if (window.confirm(`Remove the pay profile of ${nameOf(p.staff)}? Past payroll runs are not affected.`)) {
      setProfiles((x) => x.filter((y) => y.staff !== p.staff));
      logActivity("Payroll", `Pay profile removed: ${nameOf(p.staff)}`);
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Pay Profiles"
        desc="Salary structure for each person tracked in Attendance: basic, allowances, overtime rate, provident fund and tax."
        right={<button className={btnPrimary} onClick={() => open()} disabled={free.length === 0}>+ New profile</button>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="With pay profile" value={profiles.length} />
        <Stat label="Monthly fixed pay" value={m(profiles.reduce((s, p) => s + fixed(p), 0))} sub="basic + allowances" />
        <Stat label="Without profile" value={free.length} sub="active staff in Attendance" />
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Staff</th><th className={`${th} text-right`}>Basic</th><th className={`${th} text-right`}>Allowances</th><th className={`${th} text-right`}>Fixed pay</th><th className={th}>Rules</th><th className={th}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {profiles.map((p) => (
              <tr key={p.staff}>
                <td className={td}><div className="font-semibold">{nameOf(p.staff)}</div><div className="text-xs font-bold text-[#00682A]">{p.staff}</div></td>
                <td className={`${td} text-right`}>{m(p.basic)}</td>
                <td className={`${td} text-right`}>{m(fixed(p) - p.basic)}</td>
                <td className={`${td} text-right font-semibold`}>{m(fixed(p))}</td>
                <td className={td}><div className="flex flex-wrap gap-1"><Badge kind="info">OT x{p.otMultiplier}</Badge>{p.pf && <Badge kind="ok">PF</Badge>}{p.taxable && <Badge kind="warn">Tax</Badge>}</div></td>
                <td className={td}><div className="flex gap-2"><button className={btnGhost} onClick={() => open(p)}>Edit</button><button className={btnGhost} onClick={() => remove(p)}>Remove</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {profiles.length === 0 && <Empty text="No pay profiles yet. Add people in Attendance > Staff first." />}
      </div>

      {editing && (
        <Modal title={editing === "new" ? "New pay profile" : "Edit pay profile"} onClose={() => setEditing(null)}>
          <Field label="Person">
            <select className={inputCls} disabled={editing !== "new"} value={form.staff} onChange={(e) => setForm({ ...form, staff: e.target.value })}>
              {(editing === "new" ? free : staff.filter((s) => s.id === form.staff)).map((s) => <option key={s.id} value={s.id}>{s.name} ({s.id})</option>)}
            </select>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Basic salary (monthly)"><input type="number" min="0" className={inputCls} value={form.basic} onChange={(e) => setForm({ ...form, basic: e.target.value })} /></Field>
            <Field label="Overtime multiplier"><input type="number" min="0" step="0.5" className={inputCls} value={form.otMultiplier} onChange={(e) => setForm({ ...form, otMultiplier: e.target.value })} /></Field>
          </div>
          <p className="mb-1 text-xs font-semibold text-[#35523F]">Fixed allowances (monthly)</p>
          <div className="mb-3 space-y-2">
            {allow.map((a, i) => (
              <div key={i} className="grid grid-cols-12 gap-2">
                <input placeholder="Name" className={`${inputCls} col-span-6`} value={a.name} onChange={(e) => setAllow((p) => p.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
                <input type="number" min="0" placeholder="Amount" className={`${inputCls} col-span-4`} value={a.amount} onChange={(e) => setAllow((p) => p.map((x, j) => (j === i ? { ...x, amount: e.target.value } : x)))} />
                <button className={`${btnGhost} col-span-2`} onClick={() => setAllow((p) => p.filter((_, j) => j !== i))}>x</button>
              </div>
            ))}
            <button className={btnGhost} onClick={() => setAllow((p) => [...p, { name: "", amount: "" }])}>+ Add allowance</button>
          </div>
          <Field label="Pay starts on (leave empty for a full month; used for new joiners)"><input type="date" className={inputCls} value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></Field>
          <div className="mb-4 flex flex-wrap gap-4 text-sm text-[#0B2E17]">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.pf} onChange={(e) => setForm({ ...form, pf: e.target.checked })} /> Provident fund</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.taxable} onChange={(e) => setForm({ ...form, taxable: e.target.checked })} /> Income tax withheld</label>
          </div>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button><button className={btnPrimary} onClick={save}>Save</button></div>
        </Modal>
      )}
    </main>
  );
}
