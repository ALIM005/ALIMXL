"use client";

import { useMemo, useState } from "react";
import { Empty, PageHead, Stat, td, th, tableWrap, today, useStore } from "../../production/ui";
import { CUS_KEY, INV_KEY, SET_KEY, invBalance, money, round2, seedCustomers, seedInvoices, seedSettings, totals } from "../../sales/data";
import type { Customer, Invoice, Settings } from "../../sales/data";
import ReportBar from "../report-bar";
import { downloadCsv, inRange, rangeFor } from "../lib";
import type { RangeKey } from "../lib";

export default function SalesReportPage() {
  const [invoices] = useStore<Invoice[]>(INV_KEY, seedInvoices);
  const [customers] = useStore<Customer[]>(CUS_KEY, seedCustomers);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [range, setRange] = useState<RangeKey>("year");
  const m = (n: number) => money(settings.currency, n);

  const data = useMemo(() => {
    const r = rangeFor(range);
    const live = invoices.filter((i) => i.state === "Sent");
    const inPeriod = live.filter((i) => inRange(i.issued, r));
    const months = new Map<string, { count: number; net: number; tax: number; total: number; collected: number }>();
    const get = (k: string) => {
      const v = months.get(k) ?? { count: 0, net: 0, tax: 0, total: 0, collected: 0 };
      months.set(k, v);
      return v;
    };
    for (const i of inPeriod) {
      const t = totals(i.lines, i.discount, i.taxRate);
      const v = get(i.issued.slice(0, 7));
      v.count += 1;
      v.net += t.subtotal - t.discount;
      v.tax += t.tax;
      v.total += t.total;
    }
    let collected = 0;
    for (const i of live) {
      for (const p of i.payments) {
        if (inRange(p.date, r)) {
          collected += p.amount;
          get(p.date.slice(0, 7)).collected += p.amount;
        }
      }
    }
    const byCus = new Map<string, { count: number; total: number; owed: number }>();
    for (const i of inPeriod) {
      const v = byCus.get(i.customer) ?? { count: 0, total: 0, owed: 0 };
      v.count += 1;
      v.total += totals(i.lines, i.discount, i.taxRate).total;
      v.owed += Math.max(0, invBalance(i));
      byCus.set(i.customer, v);
    }
    const cus = Array.from(byCus.entries())
      .map(([id, v]) => ({ name: customers.find((c) => c.id === id)?.company || customers.find((c) => c.id === id)?.name || "(deleted customer)", ...v }))
      .sort((a, b) => b.total - a.total);
    const monthRows = Array.from(months.entries()).sort((a, b) => (a[0] < b[0] ? 1 : -1));
    const sum = (f: (i: Invoice) => number) => inPeriod.reduce((s, i) => s + f(i), 0);
    return {
      count: inPeriod.length,
      net: round2(sum((i) => { const t = totals(i.lines, i.discount, i.taxRate); return t.subtotal - t.discount; })),
      tax: round2(sum((i) => totals(i.lines, i.discount, i.taxRate).tax)),
      total: round2(sum((i) => totals(i.lines, i.discount, i.taxRate).total)),
      collected: round2(collected),
      monthRows,
      cus,
    };
  }, [invoices, customers, range]);

  const exportCsv = () => {
    const rows: (string | number)[][] = [["Month", "Invoices", "Net sales", "Tax", "Total invoiced", "Collected"]];
    for (const [k, v] of data.monthRows) rows.push([k, v.count, round2(v.net), round2(v.tax), round2(v.total), round2(v.collected)]);
    rows.push([], ["Customer", "Invoices", "Total invoiced", "Outstanding"]);
    for (const c of data.cus) rows.push([c.name, c.count, round2(c.total), round2(c.owed)]);
    downloadCsv(`sales-report-${today()}.csv`, rows);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Sales Report" desc={`Sent invoices (drafts and void invoices excluded), by issue date. Currency: ${settings.currency}.`} />
      <ReportBar range={range} onRange={setRange} onCsv={exportCsv} />
      <div id="report-print">
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <Stat label="Invoices" value={data.count} />
          <Stat label="Net sales" value={m(data.net)} sub="after discount, before tax" />
          <Stat label="Tax" value={m(data.tax)} />
          <Stat label="Total invoiced" value={m(data.total)} />
          <Stat label="Collected" value={m(data.collected)} sub="payments dated in period" />
        </div>

        <h2 className="mb-2 text-sm font-black uppercase tracking-wider text-[#4B6355]">By month</h2>
        <div className={`${tableWrap} mb-6`}>
          <table className="w-full">
            <thead className="bg-[#F2FAF5]">
              <tr>
                <th className={th}>Month</th><th className={`${th} text-right`}>Invoices</th><th className={`${th} text-right`}>Net sales</th>
                <th className={`${th} text-right`}>Tax</th><th className={`${th} text-right`}>Total invoiced</th><th className={`${th} text-right`}>Collected</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3F4E8]">
              {data.monthRows.map(([k, v]) => (
                <tr key={k}>
                  <td className={`${td} font-semibold`}>{k}</td>
                  <td className={`${td} text-right`}>{v.count}</td>
                  <td className={`${td} text-right`}>{m(v.net)}</td>
                  <td className={`${td} text-right`}>{m(v.tax)}</td>
                  <td className={`${td} text-right`}>{m(v.total)}</td>
                  <td className={`${td} text-right`}>{m(v.collected)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.monthRows.length === 0 && <Empty text="No sent invoices in this period." />}
        </div>

        <h2 className="mb-2 text-sm font-black uppercase tracking-wider text-[#4B6355]">By customer</h2>
        <div className={tableWrap}>
          <table className="w-full">
            <thead className="bg-[#F2FAF5]">
              <tr><th className={th}>Customer</th><th className={`${th} text-right`}>Invoices</th><th className={`${th} text-right`}>Total invoiced</th><th className={`${th} text-right`}>Still outstanding</th></tr>
            </thead>
            <tbody className="divide-y divide-[#E3F4E8]">
              {data.cus.map((c) => (
                <tr key={c.name}>
                  <td className={`${td} font-semibold`}>{c.name}</td>
                  <td className={`${td} text-right`}>{c.count}</td>
                  <td className={`${td} text-right`}>{m(c.total)}</td>
                  <td className={`${td} text-right`}>{m(c.owed)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {data.cus.length === 0 && <Empty text="No customers invoiced in this period." />}
        </div>
      </div>
    </main>
  );
}
