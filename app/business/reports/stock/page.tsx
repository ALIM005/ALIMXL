"use client";

import { useMemo } from "react";
import { Badge, Empty, PageHead, Stat, num, td, th, tableWrap, today, useStore } from "../../production/ui";
import { MAT_KEY, seedMaterials } from "../../production/data";
import type { Mat } from "../../production/data";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import ReportBar from "../report-bar";
import { downloadCsv } from "../lib";

export default function StockReportPage() {
  const [mats] = useStore<Mat[]>(MAT_KEY, seedMaterials);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const m = (n: number) => money(settings.currency, n);

  const { rows, total } = useMemo(() => {
    const list = mats.map((x) => ({ x, value: x.stock * x.unitCost }));
    list.sort((a, b) => b.value - a.value);
    return { rows: list, total: list.reduce((s, r) => s + r.value, 0) };
  }, [mats]);

  const level = (x: Mat) => (x.stock <= 0 ? "Out of stock" : x.stock <= x.reorder ? "Reorder" : "OK");

  const exportCsv = () => {
    const out: (string | number)[][] = [["ID", "Material", "Unit", "Stock", "Unit cost", "Stock value", "% of total", "Reorder point", "Days of cover", "Status"]];
    for (const { x, value } of rows)
      out.push([x.id, x.name, x.unit, x.stock, x.unitCost, Math.round(value * 100) / 100, total > 0 ? Math.round((value / total) * 1000) / 10 : 0, x.reorder, x.dailyUse > 0 ? Math.round((x.stock / x.dailyUse) * 10) / 10 : "", level(x)]);
    downloadCsv(`stock-valuation-${today()}.csv`, out);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Stock Valuation" desc="Raw material stock at unit cost, largest value first, with reorder status and days of cover." />
      <ReportBar onCsv={exportCsv} />
      <div id="report-print">
        <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Stat label="Total stock value" value={m(total)} sub="stock x unit cost" />
          <Stat label="Materials" value={mats.length} />
          <Stat label="Need reorder" value={mats.filter((x) => level(x) === "Reorder").length} />
          <Stat label="Out of stock" value={mats.filter((x) => level(x) === "Out of stock").length} />
        </div>
        <div className={tableWrap}>
          <table className="w-full">
            <thead className="bg-[#F2FAF5]">
              <tr>
                <th className={th}>Material</th><th className={`${th} text-right`}>Stock</th><th className={`${th} text-right`}>Unit cost</th>
                <th className={`${th} text-right`}>Value</th><th className={`${th} text-right`}>% of total</th><th className={`${th} text-right`}>Days of cover</th><th className={th}>Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E3F4E8]">
              {rows.map(({ x, value }) => (
                <tr key={x.id}>
                  <td className={td}><div className="font-semibold">{x.name}</div><div className="text-xs font-bold text-[#00682A]">{x.id}</div></td>
                  <td className={`${td} text-right`}>{num(x.stock)} {x.unit}</td>
                  <td className={`${td} text-right`}>{m(x.unitCost)}</td>
                  <td className={`${td} text-right font-semibold`}>{m(value)}</td>
                  <td className={`${td} text-right`}>{total > 0 ? `${((value / total) * 100).toFixed(1)}%` : "-"}</td>
                  <td className={`${td} text-right`}>{x.dailyUse > 0 ? (x.stock / x.dailyUse).toFixed(1) : "-"}</td>
                  <td className={td}><Badge kind={level(x) === "OK" ? "ok" : level(x) === "Reorder" ? "warn" : "bad"}>{level(x)}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
          {rows.length === 0 && <Empty text="No materials yet. Add them in Production > Raw Materials." />}
        </div>
      </div>
    </main>
  );
}
