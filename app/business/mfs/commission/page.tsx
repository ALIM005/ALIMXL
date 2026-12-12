"use client";

import { useMemo, useState } from "react";
import { Empty, PageHead, Stat, btnGhost, inputCls, num, td, th, tableWrap, useStore } from "../../production/ui";
import { downloadCsv } from "../../reports/lib";
import { CUSTOMER_TYPES, PROVIDERS, TX_KEY, round2, seedTxs, todayStr } from "../data";
import type { Tx } from "../data";

export default function CommissionPage() {
  const [txs] = useStore<Tx[]>(TX_KEY, seedTxs);
  const [month, setMonth] = useState(todayStr().slice(0, 7));

  const rows = useMemo(() => {
    const out: { provider: string; type: string; count: number; volume: number; fee: number; commission: number }[] = [];
    for (const p of PROVIDERS) {
      for (const t of CUSTOMER_TYPES) {
        const list = txs.filter((x) => !x.voided && x.provider === p && x.type === t && x.date.startsWith(month));
        if (list.length === 0) continue;
        out.push({ provider: p, type: t, count: list.length, volume: round2(list.reduce((s, x) => s + x.amount, 0)), fee: round2(list.reduce((s, x) => s + x.fee, 0)), commission: round2(list.reduce((s, x) => s + x.commission, 0)) });
      }
    }
    return out;
  }, [txs, month]);

  const sum = (k: "count" | "volume" | "fee" | "commission") => round2(rows.reduce((s, r) => s + r[k], 0));
  const best = [...PROVIDERS].map((p) => ({ p, c: round2(rows.filter((r) => r.provider === p).reduce((s, r) => s + r.commission + r.fee, 0)) })).sort((a, b) => b.c - a.c)[0];

  const exportCsv = () => {
    const o: (string | number)[][] = [["Provider", "Type", "Transactions", "Volume", "Service fees", "Commission", "Total earned"]];
    for (const r of rows) o.push([r.provider, r.type, r.count, r.volume, r.fee, r.commission, round2(r.fee + r.commission)]);
    downloadCsv(`mfs-commission-${month}.csv`, o);
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-5">
      <PageHead title="Commission" desc="What you earned by provider and service in a month, from commission and your own service fees." right={<div className="flex gap-2"><input type="month" className={`${inputCls} w-auto`} value={month} onChange={(e) => setMonth(e.target.value)} /><button className={btnGhost} onClick={exportCsv}>Export CSV</button></div>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Transactions" value={sum("count")} />
        <Stat label="Volume handled" value={num(sum("volume"))} />
        <Stat label="Total earned" value={num(round2(sum("fee") + sum("commission")))} sub={`${num(sum("commission"))} commission + ${num(sum("fee"))} fees`} />
        <Stat label="Top provider" value={best && best.c > 0 ? best.p : "-"} sub={best && best.c > 0 ? num(best.c) : undefined} />
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Provider</th><th className={th}>Service</th><th className={`${th} text-right`}>Count</th><th className={`${th} text-right`}>Volume</th><th className={`${th} text-right`}>Fees</th><th className={`${th} text-right`}>Commission</th></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((r) => <tr key={`${r.provider}${r.type}`}><td className={`${td} font-semibold`}>{r.provider}</td><td className={td}>{r.type}</td><td className={`${td} text-right`}>{r.count}</td><td className={`${td} text-right`}>{num(r.volume)}</td><td className={`${td} text-right`}>{num(r.fee)}</td><td className={`${td} text-right font-bold`}>{num(r.commission)}</td></tr>)}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No transactions in this month." />}
      </div>
      <p className="mt-3 text-xs text-[#4B6355]">Commission shown is what you recorded on each transaction. Compare it with the provider&apos;s own statement.</p>
    </main>
  );
}
