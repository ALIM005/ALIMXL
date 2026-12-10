"use client";

import { useMemo } from "react";
import { Empty, PageHead, Stat, td, th, tableWrap, today, useStore } from "../../production/ui";
import ReportBar from "../../reports/report-bar";
import { downloadCsv } from "../../reports/lib";
import { SET_KEY, money, round2, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { BILL_KEY, SUP_KEY, billBalance, seedBills, seedSuppliers } from "../data";
import type { Bill, Supplier } from "../data";

const BUCKETS = ["Current", "1-30 days", "31-60 days", "61-90 days", "90+ days"];

const bucket = (days: number) => (days <= 0 ? 0 : days <= 30 ? 1 : days <= 60 ? 2 : days <= 90 ? 3 : 4);

export default function PayablesAgingPage() {
  const [bills] = useStore<Bill[]>(BILL_KEY, seedBills);
  const [suppliers] = useStore<Supplier[]>(SUP_KEY, seedSuppliers);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const now = today();
  const m = (n: number) => money(settings.currency, n);

  const data = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const b of bills) {
      const bal = billBalance(b);
      if (b.state !== "Open" || bal <= 0) continue;
      const days = Math.round((Date.parse(now) - Date.parse(b.due)) / 86400000);
      const row = map.get(b.supplier) ?? [0, 0, 0, 0, 0];
      row[bucket(days)] += bal;
      map.set(b.supplier, row);
    }
    const rows = Array.from(map.entries())
      .map(([id, v]) => ({ name: suppliers.find((s) => s.id === id)?.name ?? "(deleted)", v: v.map(round2), total: round2(v.reduce((a, b) => a + b, 0)) }))
      .sort((a, b) => b.total - a.total);
    const cols = BUCKETS.map((_, i) => round2(rows.reduce((s, r) => s + r.v[i], 0)));
    return { rows, cols, total: round2(cols.reduce((a, b) => a + b, 0)) };
  }, [bills, suppliers, now]);

  const exportCsv = () => {
    const out: (string | number)[][] = [["Supplier", ...BUCKETS, "Total"]];
    for (const r of data.rows) out.push([r.name, ...r.v, r.total]);
    out.push(["Total", ...data.cols, data.total]);
    downloadCsv(`payables-aging-${now}.csv`, out);
  };

  const pastDue = round2(data.total - data.cols[0]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Payables Aging" desc="Unpaid bills grouped by how many days past the due date they are, as at today." />
      <ReportBar onCsv={exportCsv} />
      <div id="report-print">
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
          <Stat label="Total payable" value={m(data.total)} />
          <Stat label="Past due" value={m(pastDue)} sub={data.total > 0 ? `${Math.round((pastDue / data.total) * 100)}% of payable` : ""} />
          <Stat label="Suppliers owed" value={data.rows.length} />
        </div>
        <div className={tableWrap}>
          <table className="w-full">
            <thead className="bg-[#F2FAF5]">
              <tr><th className={th}>Supplier</th>{BUCKETS.map((b) => <th key={b} className={`${th} text-right`}>{b}</th>)}<th className={`${th} text-right`}>Total</th></tr>
            </thead>
            <tbody className="divide-y divide-[#E3F4E8]">
              {data.rows.map((r) => (
                <tr key={r.name}>
                  <td className={`${td} font-semibold`}>{r.name}</td>
                  {r.v.map((x, i) => <td key={i} className={`${td} text-right`}>{x > 0 ? m(x) : "-"}</td>)}
                  <td className={`${td} text-right font-bold`}>{m(r.total)}</td>
                </tr>
              ))}
              {data.rows.length > 0 && (
                <tr className="bg-[#F2FAF5] font-black">
                  <td className={td}>Total</td>
                  {data.cols.map((x, i) => <td key={i} className={`${td} text-right`}>{x > 0 ? m(x) : "-"}</td>)}
                  <td className={`${td} text-right`}>{m(data.total)}</td>
                </tr>
              )}
            </tbody>
          </table>
          {data.rows.length === 0 && <Empty text="No unpaid bills." />}
        </div>
        <p className="mt-3 text-xs text-[#4B6355]">Draft and void bills are not counted. Current means not yet due.</p>
      </div>
    </main>
  );
}
