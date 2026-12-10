"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, td, th, tableWrap, today, useStore } from "../../production/ui";
import { REC_KEY, SHIFT_KEY, STAFF_KEY, seedRecords, seedShifts, seedStaff } from "../data";
import type { Rec, Shift, Staff } from "../data";

const blank = { name: "", dept: "", shift: "", active: true };

export default function StaffPage() {
  const [staff, setStaff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [shifts] = useStore<Shift[]>(SHIFT_KEY, seedShifts);
  const [recs] = useStore<Rec[]>(REC_KEY, seedRecords);
  const [q, setQ] = useState("");
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | "new" | null>(null);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return staff.filter((s) => !t || `${s.name} ${s.dept} ${s.id}`.toLowerCase().includes(t));
  }, [staff, q]);

  const open = (s?: Staff) => {
    setForm(s ? { name: s.name, dept: s.dept, shift: s.shift, active: s.active } : { ...blank, shift: shifts[0]?.id ?? "" });
    setEditing(s ? s.id : "new");
  };

  const save = () => {
    if (!form.name.trim() || !form.shift) return;
    const data = { name: form.name.trim(), dept: form.dept.trim() || "General", shift: form.shift, active: form.active };
    if (editing === "new") {
      const id = nextId("S", staff.map((s) => s.id));
      setStaff((p) => [...p, { id, since: today(), ...data }]);
      logActivity("Attendance", `New staff: ${data.name}`);
    } else {
      setStaff((p) => p.map((s) => (s.id === editing ? { ...s, ...data } : s)));
      logActivity("Attendance", `Staff updated: ${data.name}`);
    }
    setEditing(null);
  };

  const remove = (s: Staff) => {
    if (recs.some((r) => r.staff === s.id)) {
      window.alert("This person has attendance records. Mark them inactive instead of deleting.");
      return;
    }
    if (window.confirm(`Delete ${s.name}?`)) {
      logActivity("Attendance", `Staff deleted: ${s.name}`);
      setStaff((p) => p.filter((x) => x.id !== s.id));
    }
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Staff"
        desc="People tracked in attendance, with their shift. Attendance counts start from the date a person was added."
        right={<button className={btnPrimary} onClick={() => open()} disabled={shifts.length === 0}>+ New staff</button>}
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Staff" value={staff.length} />
        <Stat label="Active" value={staff.filter((s) => s.active).length} />
        <Stat label="Shifts" value={shifts.length} />
      </div>
      <input className={`${inputCls} mb-4 max-w-xs`} placeholder="Search name or department..." value={q} onChange={(e) => setQ(e.target.value)} />
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Name</th><th className={th}>Department</th><th className={th}>Shift</th><th className={th}>Since</th><th className={th}>Status</th><th className={th}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((s) => (
              <tr key={s.id}>
                <td className={td}><div className="font-semibold">{s.name}</div><div className="text-xs font-bold text-[#00682A]">{s.id}</div></td>
                <td className={td}>{s.dept}</td>
                <td className={td}>{shifts.find((x) => x.id === s.shift)?.name ?? "(deleted)"}</td>
                <td className={td}>{s.since}</td>
                <td className={td}><Badge kind={s.active ? "ok" : "mute"}>{s.active ? "Active" : "Inactive"}</Badge></td>
                <td className={td}><div className="flex gap-2"><button className={btnGhost} onClick={() => open(s)}>Edit</button><button className={btnGhost} onClick={() => remove(s)}>Delete</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No staff match." />}
      </div>

      {editing && (
        <Modal title={editing === "new" ? "New staff" : "Edit staff"} onClose={() => setEditing(null)}>
          <Field label="Name"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <Field label="Department"><input className={inputCls} value={form.dept} onChange={(e) => setForm({ ...form, dept: e.target.value })} /></Field>
          <Field label="Shift">
            <select className={inputCls} value={form.shift} onChange={(e) => setForm({ ...form, shift: e.target.value })}>
              {shifts.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.start}-{s.end})</option>)}
            </select>
          </Field>
          <label className="mb-4 flex items-center gap-2 text-sm text-[#0B2E17]">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active
          </label>
          <div className="flex justify-end gap-2">
            <button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button>
            <button className={btnPrimary} onClick={save}>Save</button>
          </div>
        </Modal>
      )}
    </main>
  );
}
