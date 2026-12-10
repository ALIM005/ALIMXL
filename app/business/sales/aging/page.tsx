"use client";

import { useMemo } from "react";
import { Empty, PageHead, Stat, td, th, tableWrap, today, useStore } from "../../production/ui";
import { CUS_KEY, INV_KEY, SET_KEY, daysBetween, invBalance, money, seedCustomers, seedInvoices, seedSettings } from "../data";
import type { Customer, Invoice, Settings } from "../data";

const BUCKETS = ["Current", "1-30", "31-60", "61-90", "90+"] as const;
const bucket = (late: number) => (late <= 0 ? 0 : late <= 30 ? 1 : late <= 60 ? 2 : late <= 90 ? 3 : 4);

export default function AgingPage() {
  const [invoices] = useStore<Invoice[]>(INV_KEY, seedInvoices);
  const [customers] = useStore<Customer[]>(CUS_KEY, seedCustomers);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const day = today();
  const m = (n: number) => money(settings.currency, n);

  const { rows, sums, total } = useMemo(() => {
    const map = new Map<string, number[]>();
    for (const i of invoices) {
      if (i.state !== "Sent") continue;
      const bal = invBalance(i);
      if (bal <= 0) continue;
      const arr = map.get(i.customer) ?? [0, 0, 0, 0, 0];
      arr[bucket(daysBetween(i.due, day))] += bal;
      map.set(i.customer, arr);
    }
    const list = Array.from(map.entries()).map(([id, b]) => {
      const c = customers.find((x) => x.id === id);
      return { name: c ? c.company || c.name : "(deleted customer)", b, sum: b.reduce((s, v) => s + v, 0) };
    });
    list.sort((a, b) => b.sum - a.sum);
    const s = [0, 0, 0, 0, 0];
    for (const r of list) r.b.forEach((v, k) => (s[k] += v));
    return { rows: list, sums: s, total: s.reduce((a, v) => a + v, 0) };
  }, [invoices, customers, day]);

  const overdue = sums.slice(1).reduce((a, v) => a + v, 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Receivables Aging" desc="Unpaid invoices grouped by how many days past the due date they are, as at today." />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Total receivable" value={m(total)} />
        <Stat label="Past due" value={m(overdue)} sub={total > 0 ? `${((overdue / total) * 100).toFixed(0)}% of receivable` : undefined} />
        <Stat label="Customers owing" value={rows.length} />
      </div>

      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr>
              <th className={th}>Customer</th>
              {BUCKETS.map((b) => (
                <th key={b} className={`${th} text-right`}>{b === "Current" ? b : `${b} days`}</th>
              ))}
              <th className={`${th} text-right`}>Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((r) => (
              <tr key={r.name}>
                <td className={`${td} font-semibold`}>{r.name}</td>
                {r.b.map((v, k) => (
                  <td key={k} className={`${td} text-right ${k >= 3 && v > 0 ? "font-bold text-red-700" : ""}`}>{v > 0 ? m(v) : "-"}</td>
                ))}
                <td className={`${td} text-right font-bold`}>{m(r.sum)}</td>
              </tr>
            ))}
          </tbody>
          {rows.length > 0 && (
            <tfoot>
              <tr className="border-t-2 border-[#BFDDC8] bg-[#F2FAF5]">
                <td className={`${td} font-black`}>Total</td>
                {sums.map((v, k) => (
                  <td key={k} className={`${td} text-right font-black`}>{m(v)}</td>
                ))}
                <td className={`${td} text-right font-black`}>{m(total)}</td>
              </tr>
            </tfoot>
          )}
        </table>
        {rows.length === 0 && <Empty text="No unpaid invoices. Sent invoices with a balance appear here." />}
      </div>
      <p className="mt-3 text-xs text-[#4B6355]">Draft and void invoices are not counted. Aging is measured from the due date: Current means not yet due.</p>
    </main>
  );
}
