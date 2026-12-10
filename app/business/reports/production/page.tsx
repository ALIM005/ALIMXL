"use client";

import { useMemo } from "react";
import { Badge, Bar, Empty, PageHead, Stat, num, pct, td, th, tableWrap, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { OEE_KEY, WO_KEY } from "../../production/data";
import ReportBar from "../report-bar";
import { downloadCsv } from "../lib";

interface Wo {
  id: string;
  product: string;
  line: string;
  qty: number;
  produced: number;
  scrap: number;
  due: string;
  status: string;
}

interface Oee {
  id: string;
  date: string;
  machine: string;
  planned: number;
  down: number;
  cycle: number;
  total: number;
  reject: number;
}

const calc = (r: Oee) => {
  const run = Math.max(0, r.planned - r.down);
  return { planned: r.planned, run, ideal: Math.min((r.cycle * r.total) / 60, run), total: r.total, good: Math.max(0, r.total - r.reject) };
};

const rates = (s: { planned: number; run: number; ideal: number; total: number; good: number }) => {
  const a = s.planned > 0 ? s.run / s.planned : 0;
  const p = s.run > 0 ? s.ideal / s.run : 0;
  const q = s.total > 0 ? s.good / s.total : 0;
  return { a, p, q, oee: a * p * q };
};

const kindOf = (v: number): Kind => (v >= 0.85 ? "ok" : v >= 0.6 ? "warn" : "bad");
const empty = () => ({ planned: 0, run: 0, ideal: 0, total: 0, good: 0 });

export default function ProductionReportPage() {
  const [orders] = useStore<Wo[]>(WO_KEY, () => []);
  const [recs] = useStore<Oee[]>(OEE_KEY, () => []);

  const wo = useMemo(() => {
    const live = orders.filter((o) => o.status !== "Cancelled");
    const planned = live.reduce((s, o) => s + o.qty, 0);
    const made = live.reduce((s, o) => s + Math.min(o.produced, o.qty), 0);
    const produced = live.reduce((s, o) => s + o.produced, 0);
    const scrap = live.reduce((s, o) => s + o.scrap, 0);
    const byStatus = new Map<string, number>();
    for (const o of orders) byStatus.set(o.status, (byStatus.get(o.status) ?? 0) + 1);
    return {
      planned, made, scrap,
      fulfil: planned > 0 ? made / planned : 0,
      scrapRate: produced + scrap > 0 ? scrap / (produced + scrap) : 0,
      byStatus: Array.from(byStatus.entries()),
      late: orders.filter((o) => o.due < today() && o.status !== "Completed" && o.status !== "Cancelled").length,
    };
  }, [orders]);

  const oee = useMemo(() => {
    const all = empty();
    const per = new Map<string, ReturnType<typeof empty>>();
    for (const r of recs) {
      const c = calc(r);
      const m = per.get(r.machine) ?? empty();
      for (const k of Object.keys(c) as (keyof typeof c)[]) {
        m[k] += c[k];
        all[k] += c[k];
      }
      per.set(r.machine, m);
    }
    const rows = Array.from(per.entries()).map(([name, s]) => ({ name, ...rates(s) })).sort((a, b) => a.oee - b.oee);
    return { all: rates(all), rows };
  }, [recs]);

  const exportCsv = () => {
    const rows: (string | number)[][] = [["Order", "Product", "Line", "Planned", "Produced", "Scrap", "Due", "Status"]];
    for (const o of orders) rows.push([o.id, o.product, o.line, o.qty, o.produced, o.scrap, o.due, o.status]);
    rows.push([], ["Machine", "Availability %", "Performance %", "Quality %", "OEE %"]);
    for (const r of oee.rows) rows.push([r.name, Math.round(r.a * 1000) / 10, Math.round(r.p * 1000) / 10, Math.round(r.q * 1000) / 10, Math.round(r.oee * 1000) / 10]);
    downloadCsv(`production-report-${today()}.csv`, rows);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Production Summary" desc="Work order output, scrap and machine effectiveness (OEE) from the Production module." />
      <ReportBar onCsv={exportCsv} />
      <div id="report-print">
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Output vs plan" value={pct(wo.fulfil)} sub={`${num(wo.made)} of ${num(wo.planned)} units`} />
          <Stat label="Scrap rate" value={pct(wo.scrapRate)} sub={`${num(wo.scrap)} scrap units`} />
          <Stat label="Overdue orders" value={wo.late} />
          <Stat label="OEE (all records)" value={recs.length > 0 ? pct(oee.all.oee) : "-"} />
        </div>

        <h2 className="mb-2 text-sm font-black uppercase tracking-wider text-[#4B6355]">Work orders by status</h2>
        <div className="mb-6 flex flex-wrap gap-2">
          {wo.byStatus.map(([s, n]) => (
            <span key={s} className="rounded-xl border border-[#CFE5D5] bg-white px-4 py-2 text-sm text-[#0B2E17]"><b>{n}</b> {s}</span>
          ))}
          {wo.byStatus.length === 0 && <span className="text-sm text-[#4B6355]">No work orders yet.</span>}
        </div>

        <h2 className="mb-2 text-sm font-black uppercase tracking-wider text-[#4B6355]">OEE by machine (lowest first)</h2>
        <div className={tableWrap}>
          <table className="w-full">
            <thead className="bg-[#F2FAF5]">
              <tr><th className={th}>Machine</th><th className={`${th} text-right`}>Availability</th><th className={`${th} text-right`}>Performance</th><th className={`${th} text-right`}>Quality</th><th className={th}>OEE</th></tr>
            </thead>
            <tbody className="divide-y divide-[#E3F4E8]">
              {oee.rows.map((r) => (
                <tr key={r.name}>
                  <td className={`${td} font-semibold`}>{r.name}</td>
                  <td className={`${td} text-right`}>{pct(r.a)}</td>
                  <td className={`${td} text-right`}>{pct(r.p)}</td>
                  <td className={`${td} text-right`}>{pct(r.q)}</td>
                  <td className={`${td} min-w-[150px]`}>
                    <Badge kind={kindOf(r.oee)}>{pct(r.oee)}</Badge>
                    <div className="mt-1"><Bar value={r.oee * 100} kind={kindOf(r.oee)} /></div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {oee.rows.length === 0 && <Empty text="No OEE shift records yet. Add them in Production > OEE & KPI." />}
        </div>
      </div>
    </main>
  );
}
