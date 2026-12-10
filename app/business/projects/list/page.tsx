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
import { CFG_KEY, PROFILE_KEY, seedConfig, seedProfiles } from "../../payroll/data";
import type { PayConfig, Profile } from "../../payroll/data";
import { EXP_KEY, PRIORITIES, PRJ_KEY, PSTATUS, TASK_KEY, TIME_KEY, evm, health, labourRate, projectCost, seedExpenses, seedProjects, seedTasks, seedTimes } from "../data";
import type { Expense, Health, PStatus, Priority, Project, Task, TimeEntry } from "../data";

const HK: Record<Health, Kind> = { Green: "ok", Amber: "warn", Red: "bad", Done: "info", Idle: "mute" };
const blank = { name: "", client: "", manager: "", start: "", end: "", budget: "", contract: "", status: "Planning" as PStatus, priority: "Medium" as Priority, notes: "" };

export default function ProjectListPage() {
  const [projects, setProjects] = useStore<Project[]>(PRJ_KEY, seedProjects);
  const [tasks, setTasks] = useStore<Task[]>(TASK_KEY, seedTasks);
  const [times] = useStore<TimeEntry[]>(TIME_KEY, seedTimes);
  const [exps, setExps] = useStore<Expense[]>(EXP_KEY, seedExpenses);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [profiles] = useStore<Profile[]>(PROFILE_KEY, seedProfiles);
  const [cfg] = useStore<PayConfig>(CFG_KEY, seedConfig);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [filter, setFilter] = useState<"All" | PStatus>("All");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const now = today();
  const m = (n: number) => money(settings.currency, n);
  const nameOf = (id: string) => staff.find((s) => s.id === id)?.name ?? "-";
  const rate = (id: string) => labourRate(id, profiles, cfg);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return projects
      .filter((p) => (filter === "All" || p.status === filter) && (!t || `${p.name} ${p.client} ${p.id}`.toLowerCase().includes(t)))
      .map((p) => {
        const cost = projectCost(p, tasks, times, exps, rate);
        const e = evm(p, tasks, cost.total, now);
        return { p, cost, e, h: health(p, e, now) };
      });
  }, [projects, tasks, times, exps, profiles, cfg, q, filter, now]);

  const open = (p?: Project) => {
    setForm(p ? { name: p.name, client: p.client, manager: p.manager, start: p.start, end: p.end, budget: String(p.budget), contract: String(p.contract), status: p.status, priority: p.priority, notes: p.notes } : { ...blank, manager: staff[0]?.id ?? "", start: now, end: now });
    setEditing(p ? p.id : "new");
  };

  const save = () => {
    const budget = parseFloat(form.budget);
    const contract = parseFloat(form.contract || "0");
    if (!form.name.trim() || !form.start || !form.end || !(budget >= 0) || !(contract >= 0)) {
      window.alert("Enter a name, dates and a budget.");
      return;
    }
    if (form.end < form.start) {
      window.alert("The end date is before the start date.");
      return;
    }
    const data = { name: form.name.trim(), client: form.client.trim(), manager: form.manager, start: form.start, end: form.end, budget, contract, status: form.status, priority: form.priority, notes: form.notes.trim() };
    if (editing === "new") {
      const id = nextId("PRJ", projects.map((p) => p.id));
      setProjects((p) => [...p, { id, ...data }]);
      logActivity("Projects", `Project created: ${data.name}`);
    } else {
      setProjects((p) => p.map((x) => (x.id === editing ? { ...x, ...data } : x)));
      logActivity("Projects", `Project updated: ${data.name}`);
    }
    setEditing(null);
  };

  const remove = (p: Project) => {
    if (!window.confirm(`Delete ${p.name} with all its tasks and expenses? Time entries of its tasks are removed from reports.`)) return;
    setProjects((x) => x.filter((y) => y.id !== p.id));
    setTasks((x) => x.filter((y) => y.project !== p.id));
    setExps((x) => x.filter((y) => y.project !== p.id));
    logActivity("Projects", `Project deleted: ${p.name}`);
  };

  const exportCsv = () => {
    const out: (string | number)[][] = [["ID", "Project", "Client", "Status", "Health", "Start", "End", "Progress %", "Budget", "Contract", "Labour cost", "Expenses", "Total cost", "Planned value", "Earned value", "CPI", "SPI", "Forecast at completion"]];
    for (const { p, cost, e, h } of rows) out.push([p.id, p.name, p.client, p.status, h, p.start, p.end, Math.round(e.pct * 100), p.budget, p.contract, cost.labour, cost.expenses, cost.total, e.pv, e.ev, e.cpi === null ? "" : Math.round(e.cpi * 100) / 100, e.spi === null ? "" : Math.round(e.spi * 100) / 100, e.eac]);
    downloadCsv(`projects-${now}.csv`, out);
  };

  const active = rows.filter((r) => r.p.status === "Active");
  const set = (k: keyof typeof blank, v: string) => setForm((f) => ({ ...f, [k]: v }));

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Project Portfolio" desc="Every project with progress, cost against budget and a schedule and cost health check." right={<div className="flex gap-2"><button className={btnGhost} onClick={exportCsv}>Export CSV</button><button className={btnPrimary} onClick={() => open()}>+ New project</button></div>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Active projects" value={active.length} />
        <Stat label="At risk (red)" value={rows.filter((r) => r.h === "Red").length} />
        <Stat label="Total budget (active)" value={m(active.reduce((s, r) => s + r.p.budget, 0))} />
        <Stat label="Cost so far (active)" value={m(active.reduce((s, r) => s + r.cost.total, 0))} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search project or client..." value={q} onChange={(e) => setQ(e.target.value)} />
        {(["All", ...PSTATUS] as const).map((x) => <Chip key={x} active={filter === x} onClick={() => setFilter(x)}>{x}</Chip>)}
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Project</th><th className={th}>Dates</th><th className={`${th} text-right`}>Progress</th><th className={`${th} text-right`}>Cost / budget</th><th className={`${th} text-right`}>CPI</th><th className={`${th} text-right`}>SPI</th><th className={th}>Health</th><th className={th}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map(({ p, cost, e, h }) => (
              <tr key={p.id}>
                <td className={td}><div className="font-semibold">{p.name}</div><div className="text-xs text-[#4B6355]"><span className="font-bold text-[#00682A]">{p.id}</span> - {p.client || "no client"} - {nameOf(p.manager)}</div></td>
                <td className={td}><div className="text-xs">{p.start}</div><div className="text-xs">{p.end}</div></td>
                <td className={`${td} text-right`}>
                  <div className="font-semibold">{Math.round(e.pct * 100)}%</div>
                  <div className="ml-auto mt-1 h-1.5 w-20 overflow-hidden rounded-full bg-[#E3F4E8]"><div className="h-full bg-[#00B14F]" style={{ width: `${Math.round(e.pct * 100)}%` }} /></div>
                </td>
                <td className={`${td} text-right`}><div>{m(cost.total)}</div><div className="text-xs text-[#4B6355]">of {m(p.budget)}</div></td>
                <td className={`${td} text-right`}>{e.cpi === null ? "-" : e.cpi.toFixed(2)}</td>
                <td className={`${td} text-right`}>{e.spi === null ? "-" : e.spi.toFixed(2)}</td>
                <td className={td}><Badge kind={HK[h]}>{h === "Idle" ? p.status : h}</Badge></td>
                <td className={td}><div className="flex gap-2"><button className={btnGhost} onClick={() => open(p)}>Edit</button><button className={btnGhost} onClick={() => remove(p)}>Delete</button></div></td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No projects match." />}
      </div>
      <p className="mt-3 text-xs text-[#4B6355]">CPI = earned value / actual cost, SPI = earned value / planned value (earned value method). Above 1 is better than plan. Labour cost = logged hours x the person's hourly rate from Payroll pay profiles.</p>

      {editing && (
        <Modal title={editing === "new" ? "New project" : "Edit project"} wide onClose={() => setEditing(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Project name"><input className={inputCls} value={form.name} onChange={(e) => set("name", e.target.value)} /></Field>
            <Field label="Client"><input className={inputCls} value={form.client} onChange={(e) => set("client", e.target.value)} /></Field>
            <Field label="Project manager"><select className={inputCls} value={form.manager} onChange={(e) => set("manager", e.target.value)}>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
            <Field label="Status"><select className={inputCls} value={form.status} onChange={(e) => set("status", e.target.value)}>{PSTATUS.map((x) => <option key={x}>{x}</option>)}</select></Field>
            <Field label="Start"><input type="date" className={inputCls} value={form.start} onChange={(e) => set("start", e.target.value)} /></Field>
            <Field label="End"><input type="date" className={inputCls} value={form.end} onChange={(e) => set("end", e.target.value)} /></Field>
            <Field label="Cost budget"><input type="number" min="0" className={inputCls} value={form.budget} onChange={(e) => set("budget", e.target.value)} /></Field>
            <Field label="Contract value (what the client pays)"><input type="number" min="0" className={inputCls} value={form.contract} onChange={(e) => set("contract", e.target.value)} /></Field>
            <Field label="Priority"><select className={inputCls} value={form.priority} onChange={(e) => set("priority", e.target.value)}>{PRIORITIES.map((x) => <option key={x}>{x}</option>)}</select></Field>
            <Field label="Notes"><input className={inputCls} value={form.notes} onChange={(e) => set("notes", e.target.value)} /></Field>
          </div>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button><button className={btnPrimary} onClick={save}>Save</button></div>
        </Modal>
      )}
    </main>
  );
}
