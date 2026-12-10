"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Empty, Field, Modal, PageHead, btnGhost, btnPrimary, inputCls, nextId, td, th, tableWrap, useStore } from "../../production/ui";
import { SHIFT_KEY, STAFF_KEY, WEEKDAYS, seedShifts, seedStaff } from "../data";
import type { Shift, Staff } from "../data";

const blank = { name: "", start: "09:00", end: "18:00", grace: "10", breakMin: "60", offDays: [5] as number[] };

export default function ShiftsPage() {
  const [shifts, setShifts] = useStore<Shift[]>(SHIFT_KEY, seedShifts);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | "new" | null>(null);

  const open = (s?: Shift) => {
    setForm(s ? { name: s.name, start: s.start, end: s.end, grace: String(s.grace), breakMin: String(s.breakMin), offDays: s.offDays } : blank);
    setEditing(s ? s.id : "new");
  };

  const save = () => {
    const grace = parseInt(form.grace || "0", 10);
    const breakMin = parseInt(form.breakMin || "0", 10);
    if (!form.name.trim() || !form.start || !form.end || !(grace >= 0) || !(breakMin >= 0)) return;
    const data = { name: form.name.trim(), start: form.start, end: form.end, grace, breakMin, offDays: form.offDays };
    if (editing === "new") {
      const id = nextId("SH", shifts.map((s) => s.id));
      setShifts((p) => [...p, { id, ...data }]);
      logActivity("Attendance", `New shift: ${data.name}`);
    } else {
      setShifts((p) => p.map((s) => (s.id === editing ? { ...s, ...data } : s)));
      logActivity("Attendance", `Shift updated: ${data.name}`);
    }
    setEditing(null);
  };

  const remove = (s: Shift) => {
    if (staff.some((x) => x.shift === s.id)) {
      window.alert("Staff are assigned to this shift. Move them to another shift first.");
      return;
    }
    if (window.confirm(`Delete shift ${s.name}?`)) {
      logActivity("Attendance", `Shift deleted: ${s.name}`);
      setShifts((p) => p.filter((x) => x.id !== s.id));
    }
  };

  const toggleDay = (d: number) =>
    setForm((f) => ({ ...f, offDays: f.offDays.includes(d) ? f.offDays.filter((x) => x !== d) : [...f.offDays, d].sort() }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Shifts"
        desc="Working hours, grace period, unpaid break and weekly off days. Late and overtime are calculated from these."
        right={<button className={btnPrimary} onClick={() => open()}>+ New shift</button>}
      />
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Shift</th><th className={th}>Hours</th><th className={`${th} text-right`}>Grace</th><th className={`${th} text-right`}>Break</th><th className={th}>Weekly off</th><th className={`${th} text-right`}>Staff</th><th className={th}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {shifts.map((s) => (
              <tr key={s.id}>
                <td className={`${td} font-semibold`}>{s.name}</td>
                <td className={td}>{s.start} - {s.end}</td>
                <td className={`${td} text-right`}>{s.grace} min</td>
                <td className={`${td} text-right`}>{s.breakMin} min</td>
                <td className={td}>{s.offDays.length ? s.offDays.map((d) => WEEKDAYS[d]).join(", ") : "None"}</td>
                <td className={`${td} text-right`}>{staff.filter((x) => x.shift === s.id && x.active).length}</td>
                <td className={td}><div className="flex gap-2"><button className={btnGhost} onClick={() => open(s)}>Edit</button><button className={btnGhost} onClick={() => remove(s)}>Delete</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {shifts.length === 0 && <Empty text="No shifts yet." />}
      </div>

      {editing && (
        <Modal title={editing === "new" ? "New shift" : "Edit shift"} onClose={() => setEditing(null)}>
          <Field label="Name"><input className={inputCls} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Start"><input type="time" className={inputCls} value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></Field>
            <Field label="End"><input type="time" className={inputCls} value={form.end} onChange={(e) => setForm({ ...form, end: e.target.value })} /></Field>
            <Field label="Grace (minutes)"><input type="number" min="0" className={inputCls} value={form.grace} onChange={(e) => setForm({ ...form, grace: e.target.value })} /></Field>
            <Field label="Unpaid break (minutes)"><input type="number" min="0" className={inputCls} value={form.breakMin} onChange={(e) => setForm({ ...form, breakMin: e.target.value })} /></Field>
          </div>
          <p className="mb-1 text-xs font-semibold text-[#35523F]">Weekly off days</p>
          <div className="mb-4 flex flex-wrap gap-2">
            {WEEKDAYS.map((w, i) => (
              <label key={w} className="flex items-center gap-1 text-sm text-[#0B2E17]">
                <input type="checkbox" checked={form.offDays.includes(i)} onChange={() => toggleDay(i)} /> {w}
              </label>
            ))}
          </div>
          <p className="mb-4 text-xs text-[#4B6355]">If the end time is earlier than the start time, the shift runs overnight.</p>
          <div className="flex justify-end gap-2">
            <button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button>
            <button className={btnPrimary} onClick={save}>Save</button>
          </div>
        </Modal>
      )}
    </main>
  );
}
