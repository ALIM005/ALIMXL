"use client";

import { useEffect, useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, PageHead, Stat, btnGhost, btnPrimary, inputCls, num, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { REC_KEY, SHIFT_KEY, STAFF_KEY, WEEKDAYS, dayInfo, seedRecords, seedShifts, seedStaff } from "../../attendance/data";
import type { Rec, Shift, Staff } from "../../attendance/data";
import { PRJ_KEY, TASK_KEY, seedProjects, seedTasks } from "../../projects/data";
import type { Project, Task } from "../../projects/data";
import { CODES, TSCFG_KEY, TS_KEY, addDays, refLabel, seedConfig, seedSheets, sheetId, totals, weekDates, weekStartOf } from "../data";
import type { Row, Sheet, SheetStatus, TsConfig } from "../data";

const SK: Record<SheetStatus, Kind> = { Draft: "mute", Submitted: "info", Approved: "ok", Rejected: "bad" };

export default function EntryPage() {
  const [sheets, setSheets] = useStore<Sheet[]>(TS_KEY, seedSheets);
  const [cfg] = useStore<TsConfig>(TSCFG_KEY, seedConfig);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [shifts] = useStore<Shift[]>(SHIFT_KEY, seedShifts);
  const [recs] = useStore<Rec[]>(REC_KEY, seedRecords);
  const [tasks] = useStore<Task[]>(TASK_KEY, seedTasks);
  const [projects] = useStore<Project[]>(PRJ_KEY, seedProjects);
  const now = today();
  const [who, setWho] = useState(staff.find((s) => s.active)?.id ?? "");
  const [week, setWeek] = useState(weekStartOf(now, cfg.weekStart));
  const [rows, setRows] = useState<Row[]>([]);
  const [pick, setPick] = useState("");
  const id = sheetId(who, week);
  const sheet = sheets.find((s) => s.id === id);
  const status: SheetStatus = sheet?.status ?? "Draft";
  const locked = status === "Submitted" || status === "Approved";
  const dates = weekDates(week);

  useEffect(() => {
    const t = window.setTimeout(() => {
      setRows(sheets.find((s) => s.id === sheetId(who, week))?.rows.map((r) => ({ ...r, hours: [...r.hours] })) ?? []);
    }, 0);
    return () => window.clearTimeout(t);
  }, [who, week]); // eslint-disable-line react-hooks/exhaustive-deps

  const t = useMemo(() => totals(rows, cfg), [rows, cfg]);
  const person = staff.find((s) => s.id === who);
  const shift = shifts.find((s) => s.id === person?.shift);
  const clock = dates.map((d) => (dayInfo(shift, recs.find((r) => r.staff === who && r.date === d), d, now).worked || 0) / 60);
  const openTasks = tasks.filter((x) => x.status !== "Done" && !x.milestone && projects.find((p) => p.id === x.project)?.status !== "Cancelled");

  const setCell = (ri: number, di: number, raw: string) => {
    const v = Math.max(0, parseFloat(raw) || 0);
    setRows((p) => p.map((r, i) => (i === ri ? { ...r, hours: r.hours.map((h, j) => (j === di ? v : h)) } : r)));
  };

  const addRow = () => {
    if (!pick || rows.some((r) => r.ref === pick)) return;
    setRows((p) => [...p, { ref: pick, hours: [0, 0, 0, 0, 0, 0, 0] }]);
    setPick("");
  };

  const copyLast = () => {
    const prev = sheets.find((s) => s.id === sheetId(who, addDays(week, -7)));
    if (!prev) {
      window.alert("There is no timesheet for the previous week.");
      return;
    }
    setRows((p) => [...p, ...prev.rows.filter((r) => !p.some((x) => x.ref === r.ref)).map((r) => ({ ref: r.ref, hours: [0, 0, 0, 0, 0, 0, 0] }))]);
  };

  const persist = (next: SheetStatus) => {
    const base: Sheet = { id, staff: who, week, rows, status: next, submittedAt: next === "Submitted" ? now : sheet?.submittedAt ?? "", decidedAt: "", note: "" };
    setSheets((p) => (p.some((s) => s.id === id) ? p.map((s) => (s.id === id ? base : s)) : [...p, base]));
  };

  const save = () => {
    persist("Draft");
    logActivity("Time Sheet", `Draft saved: ${person?.name} week ${week}`);
  };

  const submit = () => {
    if (t.total <= 0) {
      window.alert("Enter some hours first.");
      return;
    }
    const over = t.days.findIndex((h) => h > cfg.maxDaily);
    if (over >= 0) {
      window.alert(`${dates[over]} has ${num(t.days[over])} hours, more than the daily limit of ${cfg.maxDaily}.`);
      return;
    }
    persist("Submitted");
    logActivity("Time Sheet", `Submitted: ${person?.name} week ${week} (${num(t.total)} h)`);
  };

  const recall = () => {
    if (status !== "Submitted") return;
    persist("Draft");
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Weekly Timesheet" desc="Enter hours per day against project tasks or non-project codes, then submit for approval." right={<Badge kind={SK[status]}>{status}</Badge>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select className={`${inputCls} w-auto`} value={who} onChange={(e) => setWho(e.target.value)}>{staff.filter((s) => s.active).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
        <button className={btnGhost} onClick={() => setWeek(addDays(week, -7))}>◀</button>
        <span className="text-sm font-bold text-[#0B2E17]">{dates[0]} to {dates[6]}</span>
        <button className={btnGhost} onClick={() => setWeek(addDays(week, 7))}>▶</button>
        <button className={btnGhost} onClick={() => setWeek(weekStartOf(now, cfg.weekStart))}>This week</button>
      </div>
      {status === "Rejected" && sheet?.note && <p className="mb-3 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">Returned for changes: {sheet.note}</p>}
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Total hours" value={num(t.total)} />
        <Stat label="Regular" value={num(t.regular)} sub={`up to ${cfg.regularWeek} h worked`} />
        <Stat label="Overtime" value={num(t.overtime)} />
        <Stat label="Paid leave and holiday" value={num(t.leave)} />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#CFE5D5] bg-white">
        <table className="w-full min-w-[820px] text-sm text-[#0B2E17]">
          <thead className="bg-[#F2FAF5] text-xs uppercase text-[#4B6355]">
            <tr>
              <th className="p-2 text-left">Task or code</th>
              {dates.map((d) => <th key={d} className="p-2 text-center">{WEEKDAYS[new Date(`${d}T00:00:00`).getDay()]}<div className="font-normal">{d.slice(5)}</div></th>)}
              <th className="p-2 text-right">Total</th><th className="p-2" />
            </tr>
          </thead>
          <tbody>
            {rows.map((r, ri) => {
              const lab = refLabel(r.ref, tasks, projects);
              return (
                <tr key={r.ref} className="border-t border-[#E3F4E8]">
                  <td className="p-2"><div className="font-semibold">{lab.title}</div><div className="text-xs text-[#4B6355]">{lab.sub}</div></td>
                  {r.hours.map((h, di) => (
                    <td key={di} className="p-1 text-center"><input type="number" min="0" step="0.25" disabled={locked} className={`${inputCls} w-16 text-center`} value={h === 0 ? "" : h} placeholder="0" onChange={(e) => setCell(ri, di, e.target.value)} /></td>
                  ))}
                  <td className="p-2 text-right font-bold">{num(r.hours.reduce((a, b) => a + b, 0))}</td>
                  <td className="p-2 text-right">{!locked && <button className={btnGhost} onClick={() => setRows((p) => p.filter((_, i) => i !== ri))}>x</button>}</td>
                </tr>
              );
            })}
            {rows.length > 0 && (
              <>
                <tr className="border-t-2 border-[#CFE5D5] bg-[#F7FBF8] font-bold">
                  <td className="p-2">Day total</td>
                  {t.days.map((h, i) => <td key={i} className={`p-2 text-center ${h > cfg.maxDaily ? "text-red-600" : ""}`}>{num(h)}</td>)}
                  <td className="p-2 text-right">{num(t.total)}</td><td />
                </tr>
                <tr className="text-xs text-[#4B6355]">
                  <td className="p-2">Attendance clock (worked hours)</td>
                  {clock.map((h, i) => <td key={i} className={`p-2 text-center ${h > 0 && Math.abs(h - t.days[i]) > 1 ? "font-bold text-amber-700" : ""}`}>{h > 0 ? num(Math.round(h * 100) / 100) : "-"}</td>)}
                  <td colSpan={2} />
                </tr>
              </>
            )}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No rows yet. Add a task or code below." />}
      </div>
      <p className="mt-2 text-xs text-[#4B6355]">Amber days differ from the Attendance clock by more than one hour. Overtime is the worked hours above the weekly regular limit; paid leave and holidays are not counted as worked.</p>

      {!locked && (
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <select className={`${inputCls} w-auto max-w-xs`} value={pick} onChange={(e) => setPick(e.target.value)}>
            <option value="">Add a row...</option>
            <optgroup label="Project tasks">{openTasks.map((x) => <option key={x.id} value={`task:${x.id}`}>{x.title} ({projects.find((p) => p.id === x.project)?.name ?? ""})</option>)}</optgroup>
            <optgroup label="Other time">{CODES.map((c) => <option key={c} value={`code:${c}`}>{c}</option>)}</optgroup>
          </select>
          <button className={btnGhost} onClick={addRow}>Add</button>
          <button className={btnGhost} onClick={copyLast}>Copy rows from last week</button>
          <div className="ml-auto flex gap-2"><button className={btnGhost} onClick={save}>Save draft</button><button className={btnPrimary} onClick={submit}>Submit for approval</button></div>
        </div>
      )}
      {status === "Submitted" && <div className="mt-4 flex items-center gap-3 text-sm text-[#4B6355]">Waiting for approval. <button className={btnGhost} onClick={recall}>Recall to edit</button></div>}
      {status === "Approved" && <p className="mt-4 text-sm font-semibold text-[#00682A]">Approved on {sheet?.decidedAt}. Project task hours are in Projects &gt; Time and Costs. To change this sheet, reopen it in Approvals.</p>}
    </main>
  );
}
