"use client";

import { useCallback, useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, num, td, th, tableWrap, today, useStore } from "../../production/ui";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { STAFF_KEY, seedStaff } from "../../attendance/data";
import type { Staff } from "../../attendance/data";
import { CFG_KEY, PROFILE_KEY, seedConfig, seedProfiles } from "../../payroll/data";
import type { PayConfig, Profile } from "../../payroll/data";
import { EXP_CATS, EXP_KEY, PRJ_KEY, SEL_KEY, TASK_KEY, TIME_KEY, evm, labourRate, projectCost, seedExpenses, seedProjects, seedTasks, seedTimes } from "../data";
import type { Expense, Project, Task, TimeEntry } from "../data";

export default function TimePage() {
  const [projects] = useStore<Project[]>(PRJ_KEY, seedProjects);
  const [tasks] = useStore<Task[]>(TASK_KEY, seedTasks);
  const [times, setTimes] = useStore<TimeEntry[]>(TIME_KEY, seedTimes);
  const [exps, setExps] = useStore<Expense[]>(EXP_KEY, seedExpenses);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [profiles] = useStore<Profile[]>(PROFILE_KEY, seedProfiles);
  const [cfg] = useStore<PayConfig>(CFG_KEY, seedConfig);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [sel, setSel] = useStore<string>(SEL_KEY, () => "");
  const [modal, setModal] = useState<"time" | "exp" | null>(null);
  const now = today();
  const [t, setT] = useState({ task: "", staff: "", date: now, hours: "", note: "" });
  const [x, setX] = useState({ date: now, category: EXP_CATS[0], amount: "", note: "" });
  const m = (n: number) => money(settings.currency, n);
  const project = projects.find((p) => p.id === sel) ?? projects[0];
  const nameOf = (id: string) => staff.find((s) => s.id === id)?.name ?? id;
  const rate = useCallback((id: string) => labourRate(id, profiles, cfg), [profiles, cfg]);

  const data = useMemo(() => {
    if (!project) return null;
    const myTasks = tasks.filter((k) => k.project === project.id);
    const ids = new Set(myTasks.map((k) => k.id));
    const cost = projectCost(project, tasks, times, exps, rate);
    return {
      myTasks,
      cost,
      e: evm(project, tasks, cost.total, now),
      entries: times.filter((k) => ids.has(k.task)).sort((a, b) => (a.date < b.date ? 1 : -1)),
      expenses: exps.filter((k) => k.project === project.id).sort((a, b) => (a.date < b.date ? 1 : -1)),
    };
  }, [project, tasks, times, exps, rate, now]);

  const startTime = () => {
    if (!data) return;
    setT({ task: data.myTasks[0]?.id ?? "", staff: project?.manager ?? staff[0]?.id ?? "", date: now, hours: "", note: "" });
    setModal("time");
  };

  const saveTime = () => {
    const hours = parseFloat(t.hours);
    if (!t.task || !t.staff || !(hours > 0) || hours > 24) {
      window.alert("Choose a task and a person, and enter hours between 0 and 24.");
      return;
    }
    const id = nextId("TE", times.map((k) => k.id));
    setTimes((p) => [...p, { id, task: t.task, staff: t.staff, date: t.date, hours, note: t.note.trim() }]);
    logActivity("Projects", `Time logged: ${hours} h on ${t.task}`);
    setModal(null);
  };

  const saveExp = () => {
    const amount = parseFloat(x.amount);
    if (!project || !(amount > 0)) {
      window.alert("Enter an amount.");
      return;
    }
    const id = nextId("EX", exps.map((k) => k.id));
    setExps((p) => [...p, { id, project: project.id, date: x.date, category: x.category, amount, note: x.note.trim() }]);
    logActivity("Projects", `Expense added: ${m(amount)} (${x.category})`);
    setModal(null);
  };

  const noRate = data ? data.entries.some((k) => rate(k.staff) === 0) : false;

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Time and Costs"
        desc="Hours logged against tasks and project expenses, compared with the budget."
        right={<div className="flex gap-2"><button className={btnGhost} onClick={() => { setX({ date: now, category: EXP_CATS[0], amount: "", note: "" }); setModal("exp"); }} disabled={!project}>+ Expense</button><button className={btnPrimary} onClick={startTime} disabled={!data || data.myTasks.length === 0}>+ Log time</button></div>}
      />
      <div className="mb-4"><select className={`${inputCls} w-auto`} value={project?.id ?? ""} onChange={(e) => setSel(e.target.value)}>{projects.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}</select></div>
      {!project || !data ? <Empty text="No projects yet." /> : (
        <>
          <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Budget" value={m(project.budget)} />
            <Stat label="Cost so far" value={m(data.cost.total)} sub={`${project.budget > 0 ? Math.round((data.cost.total / project.budget) * 100) : 0}% of budget`} />
            <Stat label="Forecast at completion" value={m(data.e.eac)} sub={data.e.eac > project.budget ? `over by ${m(data.e.eac - project.budget)}` : "within budget"} />
            <Stat label="Expected margin" value={m(project.contract - data.e.eac)} sub={`contract ${m(project.contract)}`} />
          </div>
          <div className="mb-5 rounded-2xl border border-[#CFE5D5] bg-white p-4 text-sm text-[#0B2E17]">
            Labour {m(data.cost.labour)} ({num(data.cost.hours)} h) + expenses {m(data.cost.expenses)}. Earned value {m(data.e.ev)} against planned value {m(data.e.pv)}.
            {noRate && <p className="mt-2 text-xs font-semibold text-amber-700">Some people logging time have no pay profile, so their hours cost nothing. Add them in Payroll &gt; Pay Profiles.</p>}
          </div>

          <h2 className="mb-2 text-base font-black text-[#0B2E17]">Time entries</h2>
          <div className={`${tableWrap} mb-6`}>
            <table className="w-full">
              <thead className="bg-[#F2FAF5]"><tr><th className={th}>Date</th><th className={th}>Task</th><th className={th}>Person</th><th className={`${th} text-right`}>Hours</th><th className={`${th} text-right`}>Cost</th><th className={th} /></tr></thead>
              <tbody className="divide-y divide-[#E3F4E8]">
                {data.entries.map((k) => (
                  <tr key={k.id}>
                    <td className={td}>{k.date}</td>
                    <td className={td}>{tasks.find((z) => z.id === k.task)?.title ?? k.task}{k.note && <div className="text-xs text-[#4B6355]">{k.note}</div>}</td>
                    <td className={td}>{nameOf(k.staff)}</td>
                    <td className={`${td} text-right`}>{num(k.hours)}</td>
                    <td className={`${td} text-right`}>{m(k.hours * rate(k.staff))}</td>
                    <td className={td}><button className={btnGhost} onClick={() => window.confirm("Delete this entry?") && setTimes((p) => p.filter((z) => z.id !== k.id))}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.entries.length === 0 && <Empty text="No time logged." />}
          </div>

          <h2 className="mb-2 text-base font-black text-[#0B2E17]">Expenses</h2>
          <div className={tableWrap}>
            <table className="w-full">
              <thead className="bg-[#F2FAF5]"><tr><th className={th}>Date</th><th className={th}>Category</th><th className={th}>Note</th><th className={`${th} text-right`}>Amount</th><th className={th} /></tr></thead>
              <tbody className="divide-y divide-[#E3F4E8]">
                {data.expenses.map((k) => (
                  <tr key={k.id}>
                    <td className={td}>{k.date}</td><td className={td}>{k.category}</td><td className={td}>{k.note || "-"}</td>
                    <td className={`${td} text-right`}>{m(k.amount)}</td>
                    <td className={td}><button className={btnGhost} onClick={() => window.confirm("Delete this expense?") && setExps((p) => p.filter((z) => z.id !== k.id))}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
            {data.expenses.length === 0 && <Empty text="No expenses." />}
          </div>
        </>
      )}

      {modal === "time" && data && (
        <Modal title="Log time" onClose={() => setModal(null)}>
          <Field label="Task"><select className={inputCls} value={t.task} onChange={(e) => setT({ ...t, task: e.target.value })}>{data.myTasks.filter((k) => !k.milestone).map((k) => <option key={k.id} value={k.id}>{k.title}</option>)}</select></Field>
          <Field label="Person"><select className={inputCls} value={t.staff} onChange={(e) => setT({ ...t, staff: e.target.value })}>{staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date"><input type="date" className={inputCls} value={t.date} onChange={(e) => setT({ ...t, date: e.target.value })} /></Field>
            <Field label="Hours"><input type="number" min="0" step="0.25" className={inputCls} value={t.hours} onChange={(e) => setT({ ...t, hours: e.target.value })} /></Field>
          </div>
          <Field label="Note"><input className={inputCls} value={t.note} onChange={(e) => setT({ ...t, note: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setModal(null)}>Cancel</button><button className={btnPrimary} onClick={saveTime}>Save</button></div>
        </Modal>
      )}

      {modal === "exp" && (
        <Modal title="Add expense" onClose={() => setModal(null)}>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Date"><input type="date" className={inputCls} value={x.date} onChange={(e) => setX({ ...x, date: e.target.value })} /></Field>
            <Field label="Category"><select className={inputCls} value={x.category} onChange={(e) => setX({ ...x, category: e.target.value })}>{EXP_CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
          </div>
          <Field label="Amount"><input type="number" min="0" className={inputCls} value={x.amount} onChange={(e) => setX({ ...x, amount: e.target.value })} /></Field>
          <Field label="Note"><input className={inputCls} value={x.note} onChange={(e) => setX({ ...x, note: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setModal(null)}>Cancel</button><button className={btnPrimary} onClick={saveExp}>Save</button></div>
        </Modal>
      )}
    </main>
  );
}
