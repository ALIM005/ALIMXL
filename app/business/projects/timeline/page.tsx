"use client";

import { useMemo } from "react";
import { Empty, PageHead, Stat, inputCls, today, useStore } from "../../production/ui";
import { STAFF_KEY, seedStaff } from "../../attendance/data";
import type { Staff } from "../../attendance/data";
import ReportBar from "../../reports/report-bar";
import { downloadCsv } from "../../reports/lib";
import { PRJ_KEY, SEL_KEY, TASK_KEY, TSTATUS, daysBetween, isBlocked, seedProjects, seedTasks } from "../data";
import type { Project, Task } from "../data";

const COLOR: Record<string, string> = { Todo: "#9DB8A6", Doing: "#2E8BFF", Review: "#E0A100", Done: "#00B14F" };

export default function TimelinePage() {
  const [projects] = useStore<Project[]>(PRJ_KEY, seedProjects);
  const [tasks] = useStore<Task[]>(TASK_KEY, seedTasks);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [sel, setSel] = useStore<string>(SEL_KEY, () => "");
  const now = today();
  const project = projects.find((p) => p.id === sel) ?? projects[0];
  const nameOf = (id: string) => staff.find((s) => s.id === id)?.name ?? "Unassigned";

  const view = useMemo(() => {
    if (!project) return null;
    const list = tasks.filter((t) => t.project === project.id).sort((a, b) => (a.start < b.start ? -1 : 1));
    const from = [project.start, ...list.map((t) => t.start)].sort()[0];
    const to = [project.end, ...list.map((t) => t.due)].sort().slice(-1)[0];
    const span = Math.max(1, daysBetween(from, to) + 1);
    return { list, from, span };
  }, [project, tasks]);

  const exportCsv = () => {
    if (!project || !view) return;
    const out: (string | number)[][] = [["ID", "Task", "Assignee", "Status", "Start", "Due", "Estimate h", "Depends on"]];
    for (const t of view.list) out.push([t.id, t.title, nameOf(t.assignee), t.status, t.start, t.due, t.est, t.blockedBy]);
    downloadCsv(`timeline-${project.id}.csv`, out);
  };

  const pos = (date: string) => (view ? (daysBetween(view.from, date) / view.span) * 100 : 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Timeline" desc="Task bars on a calendar scale. The red line is today and the dashed line is the project end." />
      <ReportBar onCsv={exportCsv} />
      <div className="mb-4"><select className={`${inputCls} w-auto`} value={project?.id ?? ""} onChange={(e) => setSel(e.target.value)}>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      {!project || !view ? <Empty text="No projects yet." /> : (
        <div id="report-print">
          <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
            <Stat label="Starts" value={project.start} />
            <Stat label="Ends" value={project.end} sub={project.end < now ? "past the end date" : `${daysBetween(now, project.end)} days left`} />
            <Stat label="Tasks" value={view.list.length} />
          </div>
          <div className="mb-3 flex flex-wrap gap-3 text-xs text-[#4B6355]">{TSTATUS.map((s) => <span key={s} className="flex items-center gap-1"><span className="inline-block h-3 w-3 rounded" style={{ background: COLOR[s] }} />{s}</span>)}</div>
          <div className="overflow-x-auto rounded-2xl border border-[#CFE5D5] bg-white p-3">
            <div className="relative min-w-[700px]">
              <div className="mb-2 flex justify-between text-xs text-[#4B6355]"><span>{view.from}</span><span>{[project.end, ...view.list.map((t) => t.due)].sort().slice(-1)[0]}</span></div>
              <div className="relative">
                {now >= view.from && pos(now) <= 100 && <div className="absolute bottom-0 top-0 z-10 w-px bg-red-500" style={{ left: `calc(220px + (100% - 220px) * ${pos(now) / 100})` }} />}
                <div className="absolute bottom-0 top-0 z-10 w-px border-l border-dashed border-[#35523F]" style={{ left: `calc(220px + (100% - 220px) * ${pos(project.end) / 100})` }} />
                {view.list.map((t) => {
                  const left = pos(t.start);
                  const width = Math.max(1.2, (daysBetween(t.start, t.due) + 1) / view.span * 100);
                  const blocked = t.status === "Todo" && isBlocked(t, tasks);
                  return (
                    <div key={t.id} className="flex items-center border-t border-[#E3F4E8] py-1.5">
                      <div className="w-[220px] shrink-0 pr-2"><p className="truncate text-sm font-semibold text-[#0B2E17]">{t.milestone ? "◆ " : ""}{t.title}</p><p className="truncate text-xs text-[#4B6355]">{nameOf(t.assignee)}{blocked ? ` - after ${t.blockedBy}` : ""}</p></div>
                      <div className="relative h-6 flex-1">
                        {t.milestone
                          ? <div className="absolute top-1 h-4 w-4 rotate-45" style={{ left: `${left}%`, background: COLOR[t.status] }} title={t.due} />
                          : <div className="absolute h-6 rounded text-[10px] leading-6 text-white" style={{ left: `${left}%`, width: `${width}%`, background: COLOR[t.status], opacity: t.status === "Done" ? 0.75 : 1 }} title={`${t.start} to ${t.due}`}><span className="px-1">{t.status}</span></div>}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
