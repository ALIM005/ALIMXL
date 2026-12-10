"use client";

import { useMemo, useState } from "react";
import { Empty, PageHead, Stat, inputCls, td, th, tableWrap, useStore } from "../../production/ui";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { ORDER_KEY, isLive, orderTotal, seedOrders } from "../data";
import type { Order } from "../data";

export default function ShopCustomersPage() {
  const [orders] = useStore<Order[]>(ORDER_KEY, seedOrders);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [q, setQ] = useState("");
  const m = (n: number) => money(settings.currency, n);

  const rows = useMemo(() => {
    const map = new Map<string, { name: string; phone: string; address: string; count: number; spent: number; last: string }>();
    for (const o of orders) {
      const key = o.phone.trim() || o.name.trim().toLowerCase();
      const v = map.get(key) ?? { name: o.name, phone: o.phone, address: o.address, count: 0, spent: 0, last: "" };
      if (o.date >= v.last) {
        v.last = o.date;
        v.name = o.name;
        v.address = o.address;
      }
      if (isLive(o)) {
        v.count += 1;
        v.spent += orderTotal(o);
      }
      map.set(key, v);
    }
    const t = q.trim().toLowerCase();
    return Array.from(map.values())
      .filter((c) => !t || `${c.name} ${c.phone}`.toLowerCase().includes(t))
      .sort((a, b) => b.spent - a.spent);
  }, [orders, q]);

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Shop Customers" desc="Built from orders and grouped by phone number. Cancelled and returned orders are not counted." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Customers" value={rows.length} />
        <Stat label="Repeat customers" value={rows.filter((c) => c.count > 1).length} sub="2 or more orders" />
        <Stat label="Total spent" value={m(rows.reduce((s, c) => s + c.spent, 0))} />
      </div>
      <input className={`${inputCls} mb-4 max-w-xs`} placeholder="Search name or phone..." value={q} onChange={(e) => setQ(e.target.value)} />
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Customer</th><th className={th}>Phone</th><th className={th}>Address</th><th className={`${th} text-right`}>Orders</th><th className={`${th} text-right`}>Spent</th><th className={th}>Last order</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((c) => (
              <tr key={`${c.phone}-${c.name}`}>
                <td className={`${td} font-semibold`}>{c.name}</td>
                <td className={td}>{c.phone || "-"}</td>
                <td className={td}>{c.address}</td>
                <td className={`${td} text-right`}>{c.count}</td>
                <td className={`${td} text-right`}>{m(c.spent)}</td>
                <td className={td}>{c.last}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No orders yet." />}
      </div>
    </main>
  );
}
