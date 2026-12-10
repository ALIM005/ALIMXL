"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, num, td, th, tableWrap, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { STAFF_KEY, WEEKDAYS, seedStaff } from "../../attendance/data";
import type { Staff } from "../../attendance/data";
import { PRJ_KEY, TASK_KEY, TIME_KEY, seedProjects, seedTasks, seedTimes } from "../../projects/data";
import type { Project, Task, TimeEntry } from "../../projects/data";
import { TSCFG_KEY, TS_KEY, entriesFor, entryPrefix, refLabel, seedConfig, seedSheets, totals, weekDates } from "../data";
import type { Sheet, SheetStatus, TsConfig } from "../data";

const SK: Record<SheetStatus, Kind> = { Draft: "mute", Submitted: "info", Approved: "ok", Rejected: "bad" };
const FILTERS: ("All" | SheetStatus)[] = ["Submitted", "Approved", "Rejected", "Draft", "All"];

export default function ApprovalsPage() {
  const [sheets, setSheets] = useStore<Sheet[]>(TS_KEY, seedSheets);
  const [cfg] = useStore<TsConfig>(TSCFG_KEY, seedConfig);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [tasks] = useStore<Task[]>(TASK_KEY, seedTasks);
  const [projects] = useStore<Project[]>(PRJ_KEY, seedProjects);
  const [, setTimes] = useStore<TimeEntry[]>(TIME_KEY, seedTimes);
  const [filter, setFilter] = useState<"All" | SheetStatus>("Submitted");
  const [viewId, setViewId] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<string | null>(null);
  const [reason, setReason] = useState("");
  const now = today();
  const nameOf = (id: string) => staff.find((s) => s.id === id)?.name ?? id;

  const rows = useMemo(() => sheets.filter((s) => filter === "All" || s.status === filter).sort((a, b) => (a.week < b.week ? 1 : -1)), [sheets, filter]);
  const pending = sheets.filter((s) => s.status === "Submitted").length;

  const approve = (s: Sheet) => {
    const entries = entriesFor(s);
    setTimes((p) => [...p.filter((e) => !e.id.startsWith(entryPrefix(s))), ...entries]);
    setSheets((p) => p.map((x) => (x.id === s.id ? { ...x, status: "Approved" as SheetStatus, decidedAt: now, note: "" } : x)));
    logActivity("Time Sheet", `Approved: ${nameOf(s.staff)} week ${s.week}`);
  };

  const approveAll = () => {
    const list = sheets.filter((s) => s.status === "Submitted");
    if (list.length === 0 || !window.confirm(`Approve ${list.length} submitted timesheets?`)) return;
    list.forEach(approve);
  };

  const reject = () => {
    const s = sheets.find((x) => x.id === rejecting);
    if (!s) return;
    if (!reason.trim()) {
      window.alert("Write a short reason so the person knows what to fix.");
      return;
    }
    setSheets((p) => p.map((x) => (x.id === s.id ? { ...x, status: "Rejected" as SheetStatus, decidedAt: now, note: reason.trim() } : x)));
    logActivity("Time Sheet", `Returned: ${nameOf(s.staff)} week ${s.week}`);
    setRejecting(null);
    setReason("");
  };

  const reopen = (s: Sheet) => {
    if (!window.confirm("Reopen this approved timesheet? Its hours are removed from Projects until it is approved again.")) return;
    setTimes((p) => p.filter((e) => !e.id.startsWith(entryPrefix(s))));
    setSheets((p) => p.map((x) => (x.id === s.id ? { ...x, status: "Draft" as SheetStatus, decidedAt: "" } : x)));
    logActivity("Time Sheet", `Reopened: ${nameOf(s.staff)} week ${s.week}`);
  };

  const view = sheets.find((s) => s.id === viewId) ?? null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Approvals" desc="Review submitted timesheets. Approving copies the project task hours into Projects, so nobody enters them twice." right={<button className={btnPrimary} onClick={approveAll} disabled={pending === 0}>Approve all submitted</button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Waiting for approval" value={pending} />
        <Stat label="Approved" value={sheets.filter((s) => s.status === "Approved").length} />
        <Stat label="Returned" value={sheets.filter((s) => s.status === "Rejected").length} />
      </div>
      <div className="mb-4 flex flex-wrap gap-2">{FILTERS.map((f) => <Chip key={f} active={filter === f} onClick={() => setFilter(f)}>{f}</Chip>)}</div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Person</th><th className={th}>Week</th><th className={`${th} text-right`}>Hours</th><th className={`${th} text-right`}>Overtime</th><th className={th}>Status</th><th className={th}>Actions</th></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((s) => {
              const t = totals(s.rows, cfg);
              return (
                <tr key={s.id}>
                  <td className={`${td} font-semibold`}>{nameOf(s.staff)}</td>
                  <td className={td}>{s.week}{s.submittedAt && <div className="text-xs text-[#4B6355]">submitted {s.submittedAt}</div>}</td>
                  <td className={`${td} text-right`}>{num(t.total)}</td>
                  <td className={`${td} text-right`}>{t.overtime > 0 ? <b>{num(t.overtime)}</b> : "-"}</td>
                  <td className={td}><Badge kind={SK[s.status]}>{s.status}</Badge></td>
                  <td className={td}>
                    <div className="flex flex-wrap gap-2">
                      <button className={btnGhost} onClick={() => setViewId(s.id)}>View</button>
                      {s.status === "Submitted" && <><button className={btnGhost} onClick={() => approve(s)}>Approve</button><button className={btnGhost} onClick={() => { setReason(""); setRejecting(s.id); }}>Return</button></>}
                      {s.status === "Approved" && <button className={btnGhost} onClick={() => reopen(s)}>Reopen</button>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="Nothing here." />}
      </div>

      {view && (
        <Modal title={`${nameOf(view.staff)} - week of ${view.week}`} wide onClose={() => setViewId(null)}>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-sm text-[#0B2E17]">
              <thead className="text-xs uppercase text-[#4B6355]"><tr><th className="p-1 text-left">Task or code</th>{weekDates(view.week).map((d) => <th key={d} className="p-1 text-center">{WEEKDAYS[new Date(`${d}T00:00:00`).getDay()]}</th>)}<th className="p-1 text-right">Total</th></tr></thead>
              <tbody>
                {view.rows.map((r) => (
                  <tr key={r.ref} className="border-t border-[#E3F4E8]">
                    <td className="p-1"><div className="font-semibold">{refLabel(r.ref, tasks, projects).title}</div><div className="text-xs text-[#4B6355]">{refLabel(r.ref, tasks, projects).sub}</div></td>
                    {r.hours.map((h, i) => <td key={i} className="p-1 text-center">{h > 0 ? num(h) : "-"}</td>)}
                    <td className="p-1 text-right font-bold">{num(r.hours.reduce((a, b) => a + b, 0))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {view.note && <p className="mt-3 text-sm text-red-700">Reason returned: {view.note}</p>}
        </Modal>
      )}

      {rejecting && (
        <Modal title="Return for changes" onClose={() => setRejecting(null)}>
          <Field label="Reason"><input className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setRejecting(null)}>Cancel</button><button className={btnPrimary} onClick={reject}>Return</button></div>
        </Modal>
      )}
    </main>
  );
}
