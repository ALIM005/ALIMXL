"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, num, td, th, tableWrap, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { downloadCsv, printStyle } from "../../reports/lib";
import { METHODS, SET_KEY, money, round2, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { REC_KEY, SHIFT_KEY, STAFF_KEY, seedRecords, seedShifts, seedStaff } from "../../attendance/data";
import type { Rec, Shift, Staff } from "../../attendance/data";
import { ADV_KEY, CFG_KEY, PROFILE_KEY, RUN_KEY, attendanceFor, computeLine, nextRunId, runTotals, seedAdvances, seedConfig, seedProfiles } from "../data";
import type { Advance, PayConfig, PayLine, Profile, Run } from "../data";

const KIND: Record<Run["status"], Kind> = { Draft: "warn", Approved: "info", Paid: "ok" };

export default function RunsPage() {
  const [runs, setRuns] = useStore<Run[]>(RUN_KEY, () => []);
  const [cfg] = useStore<PayConfig>(CFG_KEY, seedConfig);
  const [profiles] = useStore<Profile[]>(PROFILE_KEY, seedProfiles);
  const [advances, setAdvances] = useStore<Advance[]>(ADV_KEY, seedAdvances);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);
  const [shifts] = useStore<Shift[]>(SHIFT_KEY, seedShifts);
  const [recs] = useStore<Rec[]>(REC_KEY, seedRecords);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const now = today();
  const [month, setMonth] = useState(now.slice(0, 7));
  const [viewId, setViewId] = useState<string | null>(null);
  const [slip, setSlip] = useState<string | null>(null);
  const [paying, setPaying] = useState(false);
  const [pay, setPay] = useState({ date: now, method: METHODS[1] });
  const m = (n: number) => money(settings.currency, n);

  const build = (mon: string, manual: Record<string, { bonus: number; other: number }>): PayLine[] =>
    profiles
      .map((p) => ({ p, st: staff.find((s) => s.id === p.staff && s.active) }))
      .filter((x): x is { p: Profile; st: Staff } => !!x.st)
      .map(({ p, st }) => computeLine(p, st.name, mon, cfg, attendanceFor(st, mon, shifts, recs, now), advances, manual[p.staff] ?? { bonus: 0, other: 0 }));

  const manualOf = (r: Run) => Object.fromEntries(r.lines.map((l) => [l.staff, { bonus: l.bonus, other: l.other }]));

  const create = () => {
    if (runs.some((r) => r.month === month)) {
      window.alert(`A payroll run for ${month} already exists.`);
      return;
    }
    const lines = build(month, {});
    if (lines.length === 0) {
      window.alert("No active staff with a pay profile. Set up Pay Profiles first.");
      return;
    }
    const id = nextRunId(month);
    setRuns((p) => [...p, { id, month, status: "Draft", lines, advRec: {}, paidDate: "", paidMethod: "" }]);
    logActivity("Payroll", `Payroll run created: ${id}`);
    setViewId(id);
  };

  const view = runs.find((r) => r.id === viewId) ?? null;
  const patch = (id: string, change: Partial<Run>) => setRuns((p) => p.map((r) => (r.id === id ? { ...r, ...change } : r)));

  const recalc = (r: Run, manual?: Record<string, { bonus: number; other: number }>) => patch(r.id, { lines: build(r.month, manual ?? manualOf(r)) });

  const setManual = (r: Run, staffId: string, key: "bonus" | "other", raw: string) => {
    const v = Math.max(0, parseFloat(raw) || 0);
    const manual = manualOf(r);
    manual[staffId] = { ...manual[staffId], [key]: v };
    recalc(r, manual);
  };

  const approve = (r: Run) => {
    if (!window.confirm(`Approve payroll ${r.month}? Figures are locked and advance instalments are recovered.`)) return;
    const upd = advances.map((a) => ({ ...a }));
    const rec: Record<string, number> = {};
    for (const l of r.lines) {
      let need = l.advance;
      for (const a of upd.filter((x) => x.staff === l.staff).sort((x, y) => (x.date < y.date ? -1 : 1))) {
        if (need <= 0) break;
        const take = Math.min(need, a.installment, round2(a.amount - a.recovered));
        if (take > 0) {
          a.recovered = round2(a.recovered + take);
          rec[a.id] = round2((rec[a.id] ?? 0) + take);
          need = round2(need - take);
        }
      }
    }
    setAdvances(upd);
    patch(r.id, { status: "Approved", advRec: rec });
    logActivity("Payroll", `Payroll approved: ${r.id} (net ${m(runTotals(r).net)})`);
  };

  const markPaid = (r: Run) => {
    patch(r.id, { status: "Paid", paidDate: pay.date, paidMethod: pay.method });
    logActivity("Payroll", `Payroll paid: ${r.id}`);
    setPaying(false);
  };

  const remove = (r: Run) => {
    if (window.confirm(`Delete draft payroll ${r.month}?`)) {
      setRuns((p) => p.filter((x) => x.id !== r.id));
      setViewId(null);
      logActivity("Payroll", `Draft payroll deleted: ${r.id}`);
    }
  };

  const exportCsv = (r: Run) => {
    const out: (string | number)[][] = [["ID", "Name", "Present", "Late", "Half days", "Absent", "Leave", "OT hours", "Basic", "Allowances", "Overtime", "Bonus", "Earnings", "Absence/late deduction", "PF (employee)", "Income tax", "Advance", "Other", "Net pay", "PF (employer)"]];
    for (const l of r.lines) out.push([l.staff, l.name, l.present, l.late, l.half, l.absent, l.leave, l.otHours, l.basic, l.allowances, l.overtime, l.bonus, l.earnings, l.attDed, l.pfEmp, l.tax, l.advance, l.other, l.net, l.erPF]);
    downloadCsv(`payroll-${r.month}.csv`, out);
  };

  const stats = useMemo(() => {
    const last = [...runs].sort((a, b) => (a.month < b.month ? 1 : -1))[0];
    return { count: runs.length, drafts: runs.filter((r) => r.status === "Draft").length, last: last ? runTotals(last).net : 0, lastMonth: last?.month ?? "-" };
  }, [runs]);

  const slipLine = view?.lines.find((l) => l.staff === slip) ?? null;

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead
        title="Payroll Runs"
        desc="Each month: calculate from Attendance and Pay Profiles, review, approve, then mark paid."
        right={
          <div className="flex gap-2">
            <input type="month" className={`${inputCls} w-auto`} value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} />
            <button className={btnPrimary} onClick={create}>Calculate month</button>
          </div>
        }
      />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Payroll runs" value={stats.count} />
        <Stat label="Drafts" value={stats.drafts} />
        <Stat label="Latest net pay" value={m(stats.last)} sub={stats.lastMonth} />
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Month</th><th className={`${th} text-right`}>Staff</th><th className={`${th} text-right`}>Earnings</th><th className={`${th} text-right`}>Net pay</th><th className={th}>Status</th><th className={th}>Actions</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {[...runs].sort((a, b) => (a.month < b.month ? 1 : -1)).map((r) => {
              const t = runTotals(r);
              return (
                <tr key={r.id}>
                  <td className={`${td} font-bold text-[#00682A]`}>{r.month}</td>
                  <td className={`${td} text-right`}>{r.lines.length}</td>
                  <td className={`${td} text-right`}>{m(t.earnings)}</td>
                  <td className={`${td} text-right font-semibold`}>{m(t.net)}</td>
                  <td className={td}><Badge kind={KIND[r.status]}>{r.status}</Badge></td>
                  <td className={td}><button className={btnGhost} onClick={() => setViewId(r.id)}>Open</button></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {runs.length === 0 && <Empty text="No payroll runs yet. Pick a month and press Calculate month." />}
      </div>

      {view && !slipLine && (
        <Modal title={`Payroll ${view.month}`} wide onClose={() => setViewId(null)}>
          {(() => {
            const t = runTotals(view);
            const draft = view.status === "Draft";
            return (
              <>
                <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-[#0B2E17]">
                  <Badge kind={KIND[view.status]}>{view.status}</Badge>
                  <span>Earnings {m(t.earnings)} - Deductions {m(round2(t.earnings - t.net))} - Net pay <b>{m(t.net)}</b> - Employer cost {m(t.cost)}</span>
                </div>
                <div className="mb-3 overflow-x-auto rounded-xl border border-[#CFE5D5]">
                  <table className="w-full min-w-[820px] text-sm text-[#0B2E17]">
                    <thead className="bg-[#F2FAF5] text-left text-xs uppercase text-[#4B6355]">
                      <tr><th className="p-2">Staff</th><th className="p-2">Days</th><th className="p-2 text-right">Earnings</th><th className="p-2 text-right">Bonus</th><th className="p-2 text-right">Other ded.</th><th className="p-2 text-right">Deductions</th><th className="p-2 text-right">Net</th><th className="p-2" /></tr>
                    </thead>
                    <tbody>
                      {view.lines.map((l) => (
                        <tr key={l.staff} className="border-t border-[#E3F4E8]">
                          <td className="p-2 font-semibold">{l.name}</td>
                          <td className="p-2 text-xs">P {l.present} | L {l.late} | A {l.absent} | Lv {l.leave}{l.otHours > 0 && ` | OT ${num(l.otHours)}h`}</td>
                          <td className="p-2 text-right">{m(l.earnings)}</td>
                          <td className="p-2 text-right">{draft ? <input key={`b-${l.staff}-${l.bonus}`} type="number" min="0" className={`${inputCls} w-24 text-right`} defaultValue={l.bonus} onBlur={(e) => setManual(view, l.staff, "bonus", e.target.value)} /> : m(l.bonus)}</td>
                          <td className="p-2 text-right">{draft ? <input key={`o-${l.staff}-${l.other}`} type="number" min="0" className={`${inputCls} w-24 text-right`} defaultValue={l.other} onBlur={(e) => setManual(view, l.staff, "other", e.target.value)} /> : m(l.other)}</td>
                          <td className="p-2 text-right">{m(round2(l.earnings - l.net))}</td>
                          <td className="p-2 text-right font-bold">{m(l.net)}</td>
                          <td className="p-2 text-right"><button className={btnGhost} onClick={() => setSlip(l.staff)}>Payslip</button></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {view.status === "Paid" && <p className="mb-3 text-sm text-[#4B6355]">Paid on {view.paidDate} by {view.paidMethod}.</p>}
                <div className="flex flex-wrap gap-2">
                  {draft && <><button className={btnGhost} onClick={() => recalc(view)}>Recalculate</button><button className={btnPrimary} onClick={() => approve(view)}>Approve</button><button className={btnGhost} onClick={() => remove(view)}>Delete draft</button></>}
                  {view.status === "Approved" && !paying && <button className={btnPrimary} onClick={() => { setPay({ date: now, method: METHODS[1] }); setPaying(true); }}>Mark as paid</button>}
                  <button className={btnGhost} onClick={() => exportCsv(view)}>Export CSV</button>
                </div>
                {paying && (
                  <div className="mt-3 grid grid-cols-1 gap-3 rounded-xl bg-[#F2FAF5] p-3 sm:grid-cols-3">
                    <Field label="Payment date"><input type="date" className={inputCls} value={pay.date} onChange={(e) => setPay({ ...pay, date: e.target.value })} /></Field>
                    <Field label="Method"><select className={inputCls} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })}>{METHODS.map((x) => <option key={x}>{x}</option>)}</select></Field>
                    <div className="flex items-end gap-2 pb-3"><button className={btnPrimary} onClick={() => markPaid(view)}>Confirm</button><button className={btnGhost} onClick={() => setPaying(false)}>Cancel</button></div>
                  </div>
                )}
                {draft && <p className="mt-3 text-xs text-[#4B6355]">Bonus and other deductions are saved when you leave the field. Late and absent days come from Attendance up to today.</p>}
              </>
            );
          })()}
        </Modal>
      )}

      {view && slipLine && (
        <Modal title="Payslip" onClose={() => setSlip(null)}>
          <style>{printStyle}</style>
          <div id="report-print" className="text-sm text-[#0B2E17]">
            <div className="mb-3 border-b border-[#CFE5D5] pb-2">
              <p className="text-lg font-black">{settings.company || "Company"}</p>
              <p className="text-xs text-[#4B6355]">Payslip for {view.month}</p>
            </div>
            <p className="mb-1 font-bold">{slipLine.name} <span className="text-xs font-normal text-[#4B6355]">({slipLine.staff})</span></p>
            <p className="mb-3 text-xs text-[#4B6355]">Present {slipLine.present} | Late {slipLine.late} | Half {slipLine.half} | Absent {slipLine.absent} | Leave {slipLine.leave}</p>
            <table className="mb-3 w-full">
              <tbody>
                <tr className="bg-[#F2FAF5] font-bold"><td className="p-1.5" colSpan={2}>Earnings</td></tr>
                <tr><td className="p-1.5">Basic</td><td className="p-1.5 text-right">{m(slipLine.basic)}</td></tr>
                <tr><td className="p-1.5">Allowances</td><td className="p-1.5 text-right">{m(slipLine.allowances)}</td></tr>
                <tr><td className="p-1.5">Overtime ({num(slipLine.otHours)} h)</td><td className="p-1.5 text-right">{m(slipLine.overtime)}</td></tr>
                <tr><td className="p-1.5">Bonus</td><td className="p-1.5 text-right">{m(slipLine.bonus)}</td></tr>
                <tr className="border-t border-[#CFE5D5] font-bold"><td className="p-1.5">Total earnings</td><td className="p-1.5 text-right">{m(slipLine.earnings)}</td></tr>
                <tr className="bg-[#F2FAF5] font-bold"><td className="p-1.5" colSpan={2}>Deductions</td></tr>
                <tr><td className="p-1.5">Absence and late</td><td className="p-1.5 text-right">{m(slipLine.attDed)}</td></tr>
                <tr><td className="p-1.5">Provident fund</td><td className="p-1.5 text-right">{m(slipLine.pfEmp)}</td></tr>
                <tr><td className="p-1.5">Income tax</td><td className="p-1.5 text-right">{m(slipLine.tax)}</td></tr>
                <tr><td className="p-1.5">Advance recovery</td><td className="p-1.5 text-right">{m(slipLine.advance)}</td></tr>
                <tr><td className="p-1.5">Other</td><td className="p-1.5 text-right">{m(slipLine.other)}</td></tr>
                <tr className="border-t-2 border-[#0B2E17] text-base font-black"><td className="p-1.5">Net pay</td><td className="p-1.5 text-right">{m(slipLine.net)}</td></tr>
              </tbody>
            </table>
            {slipLine.erPF > 0 && <p className="text-xs text-[#4B6355]">Employer provident fund contribution: {m(slipLine.erPF)}</p>}
          </div>
          <div className="no-print mt-4 flex justify-end gap-2"><button className={btnGhost} onClick={() => setSlip(null)}>Back</button><button className={btnPrimary} onClick={() => window.print()}>Print / Save as PDF</button></div>
        </Modal>
      )}
    </main>
  );
}
