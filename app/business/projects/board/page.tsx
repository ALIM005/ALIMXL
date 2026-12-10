"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, num, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { STAFF_KEY, seedStaff } from "../../attendance/data";
import type { Staff } from "../../attendance/data";
import { PRIORITIES, PRJ_KEY, SEL_KEY, TASK_KEY, TIME_KEY, TSTATUS, isBlocked, isLate, progress, seedProjects, seedTasks, seedTimes } from "../data";
import type { Priority, Project, TStatus, Task, TimeEntry } from "../data";

const PK: Record<Priority, Kind> = { Low: "mute", Medium: "info", High: "bad" };
const blank = { project: "", title: "", assignee: "", priority: "Medium" as Priority, start: "", due: "", est: "", blockedBy: "", milestone: false };

export default function BoardPage() {
  const [projects] = useStore<Project[]>(PRJ_KEY, seedProjects);
  const [tasks, setTasks] = useStore<Task[]>(TASK_KEY, seedTasks);
  const [times, setTimes] = useStore<TimeEntry[]>(TIME_KEY, seedTimes);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [sel, setSel] = useStore<string>(SEL_KEY, () => "");
  const [who, setWho] = useState("");
  const [form, setForm] = useState(blank);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const now = today();
  const pid = projects.some((p) => p.id === sel) ? sel : projects[0]?.id ?? "";
  const nameOf = (id: string) => staff.find((s) => s.id === id)?.name ?? "Unassigned";

  const mine = useMemo(() => tasks.filter((t) => t.project === pid), [tasks, pid]);
  const shown = mine.filter((t) => !who || t.assignee === who);
  const logged = (id: string) => times.filter((t) => t.task === id).reduce((s, t) => s + t.hours, 0);

  const move = (t: Task, to: TStatus) => {
    if (to === t.status) return;
    if (to !== "Todo" && isBlocked(t, tasks)) {
      window.alert(`${t.title} is waiting for ${t.blockedBy}. Finish that task first.`);
      return;
    }
    setTasks((p) => p.map((x) => (x.id === t.id ? { ...x, status: to, doneDate: to === "Done" ? now : "" } : x)));
    logActivity("Projects", `Task ${t.id} moved to ${to}`);
  };

  const step = (t: Task, dir: 1 | -1) => {
    const i = TSTATUS.indexOf(t.status) + dir;
    if (i >= 0 && i < TSTATUS.length) move(t, TSTATUS[i]);
  };

  const open = (t?: Task) => {
    setForm(t ? { project: t.project, title: t.title, assignee: t.assignee, priority: t.priority, start: t.start, due: t.due, est: String(t.est), blockedBy: t.blockedBy, milestone: t.milestone } : { ...blank, project: pid, start: now, due: now });
    setEditing(t ? t.id : "new");
  };

  const save = () => {
    const est = form.milestone ? 0 : parseFloat(form.est || "0");
    if (!form.project || !form.title.trim() || !form.start || !form.due || !(est >= 0)) {
      window.alert("Enter the title, dates and an estimate in hours.");
      return;
    }
    if (form.due < form.start) {
      window.alert("The due date is before the start date.");
      return;
    }
    const data = { project: form.project, title: form.title.trim(), assignee: form.assignee, priority: form.priority, start: form.start, due: form.due, est, blockedBy: form.blockedBy, milestone: form.milestone };
    if (editing === "new") {
      const id = nextId("T", tasks.map((t) => t.id));
      setTasks((p) => [...p, { id, status: "Todo", doneDate: "", ...data }]);
      logActivity("Projects", `Task created: ${data.title}`);
    } else {
      setTasks((p) => p.map((t) => (t.id === editing ? { ...t, ...data } : t)));
      logActivity("Projects", `Task updated: ${data.title}`);
    }
    setEditing(null);
  };

  const remove = (id: string) => {
    const t = tasks.find((x) => x.id === id);
    if (!t || !window.confirm(`Delete "${t.title}" and its logged time?`)) return;
    setTasks((p) => p.filter((x) => x.id !== id).map((x) => (x.blockedBy === id ? { ...x, blockedBy: "" } : x)));
    setTimes((p) => p.filter((x) => x.task !== id));
    logActivity("Projects", `Task deleted: ${t.title}`);
    setEditing(null);
  };

  const pct = Math.round(progress(mine) * 100);
  const sameProject = tasks.filter((t) => t.project === form.project && t.id !== editing);

  return (
    <main className="mx-auto max-w-7xl px-4 py-5">
      <PageHead title="Task Board" desc="Move tasks across the board. A task cannot start until the task it depends on is done." right={<button className={btnPrimary} onClick={() => open()} disabled={projects.length === 0}>+ New task</button>} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <select className={`${inputCls} w-auto`} value={pid} onChange={(e) => setSel(e.target.value)}>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select>
        <select className={`${inputCls} w-auto`} value={who} onChange={(e) => setWho(e.target.value)}><option value="">Everyone</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select>
      </div>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Progress" value={`${pct}%`} sub="weighted by estimated hours" />
        <Stat label="Tasks" value={mine.length} />
        <Stat label="Late" value={mine.filter((t) => isLate(t, now)).length} />
        <Stat label="Blocked" value={mine.filter((t) => t.status === "Todo" && isBlocked(t, tasks)).length} />
      </div>

      {projects.length === 0 ? <Empty text="Create a project first." /> : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {TSTATUS.map((col) => {
            const list = shown.filter((t) => t.status === col);
            return (
              <div key={col} className="min-h-[200px] rounded-2xl border border-[#CFE5D5] bg-[#F7FBF8] p-3" onDragOver={(e) => e.preventDefault()} onDrop={() => { const t = tasks.find((x) => x.id === drag); if (t) move(t, col); setDrag(null); }}>
                <div className="mb-2 flex items-center justify-between"><h2 className="text-sm font-black text-[#0B2E17]">{col}</h2><span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-[#4B6355]">{list.length}</span></div>
                <div className="space-y-2">
                  {list.map((t) => {
                    const blocked = t.status === "Todo" && isBlocked(t, tasks);
                    const late = isLate(t, now);
                    const hrs = logged(t.id);
                    return (
                      <div key={t.id} draggable onDragStart={() => setDrag(t.id)} className="cursor-grab rounded-xl border border-[#CFE5D5] bg-white p-3 text-sm shadow-sm">
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-semibold text-[#0B2E17]">{t.milestone ? "◆ " : ""}{t.title}</p>
                          <Badge kind={PK[t.priority]}>{t.priority}</Badge>
                        </div>
                        <p className="mt-1 text-xs text-[#4B6355]">{nameOf(t.assignee)} - <span className={late ? "font-bold text-red-600" : ""}>due {t.due}{late ? " (late)" : ""}</span></p>
                        {!t.milestone && <p className="text-xs text-[#4B6355]">{num(hrs)} h logged of {num(t.est)} h{hrs > t.est && t.est > 0 ? " (over estimate)" : ""}</p>}
                        {blocked && <p className="mt-1 text-xs font-bold text-amber-700">Waiting for {t.blockedBy}</p>}
                        <div className="mt-2 flex items-center justify-between">
                          <div className="flex gap-1"><button className={btnGhost} disabled={col === "Todo"} onClick={() => step(t, -1)}>◀</button><button className={btnGhost} disabled={col === "Done"} onClick={() => step(t, 1)}>▶</button></div>
                          <button className={btnGhost} onClick={() => open(t)}>Edit</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <Modal title={editing === "new" ? "New task" : `Edit ${editing}`} wide onClose={() => setEditing(null)}>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Project"><select className={inputCls} value={form.project} onChange={(e) => setForm({ ...form, project: e.target.value, blockedBy: "" })}>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></Field>
            <Field label="Task title"><input className={inputCls} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} /></Field>
            <Field label="Assigned to"><select className={inputCls} value={form.assignee} onChange={(e) => setForm({ ...form, assignee: e.target.value })}><option value="">Unassigned</option>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
            <Field label="Priority"><select className={inputCls} value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })}>{PRIORITIES.map((x) => <option key={x}>{x}</option>)}</select></Field>
            <Field label="Start"><input type="date" className={inputCls} value={form.start} onChange={(e) => setForm({ ...form, start: e.target.value })} /></Field>
            <Field label="Due"><input type="date" className={inputCls} value={form.due} onChange={(e) => setForm({ ...form, due: e.target.value })} /></Field>
            <Field label="Estimate (hours)"><input type="number" min="0" disabled={form.milestone} className={inputCls} value={form.milestone ? "0" : form.est} onChange={(e) => setForm({ ...form, est: e.target.value })} /></Field>
            <Field label="Depends on"><select className={inputCls} value={form.blockedBy} onChange={(e) => setForm({ ...form, blockedBy: e.target.value })}><option value="">Nothing</option>{sameProject.map((t) => <option key={t.id} value={t.id}>{t.id} - {t.title}</option>)}</select></Field>
          </div>
          <label className="mb-4 flex items-center gap-2 text-sm text-[#0B2E17]"><input type="checkbox" checked={form.milestone} onChange={(e) => setForm({ ...form, milestone: e.target.checked })} /> Milestone (a date marker with no work hours)</label>
          <div className="flex justify-between gap-2">
            <div>{editing !== "new" && <button className={btnGhost} onClick={() => remove(editing)}>Delete</button>}</div>
            <div className="flex gap-2"><button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button><button className={btnPrimary} onClick={save}>Save</button></div>
          </div>
        </Modal>
      )}
    </main>
  );
}
