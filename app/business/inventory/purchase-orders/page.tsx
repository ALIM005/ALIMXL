"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import {
  ClipboardList,
  Search,
  Filter,
  PackagePlus,
  Truck,
  Calendar,
  CheckCircle2,
  Clock,
  XCircle,
} from "lucide-react";

type POStatus = "Pending" | "Approved" | "Shipped" | "Cancelled";

interface PurchaseOrder {
  id: string;
  vendor: string;
  item: string;
  amount: number;
  status: POStatus;
  date: string;
  eta: string;
}

export default function PurchaseOrdersPage() {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<POStatus | "All">("All");

  const [orders] = useState<PurchaseOrder[]>([
    {
      id: "PO-1001",
      vendor: "Al Noor Supplies",
      item: "Office Chairs",
      amount: 12000,
      status: "Approved",
      date: "2026-06-20",
      eta: "2026-06-30",
    },
    {
      id: "PO-1002",
      vendor: "Riyadh Tech Co.",
      item: "Laptops",
      amount: 85000,
      status: "Shipped",
      date: "2026-06-18",
      eta: "2026-06-28",
    },
    {
      id: "PO-1003",
      vendor: "Desert Office Mart",
      item: "Stationery Kit",
      amount: 3200,
      status: "Pending",
      date: "2026-06-25",
      eta: "2026-07-05",
    },
    {
      id: "PO-1004",
      vendor: "Global Office Hub",
      item: "Printers",
      amount: 22000,
      status: "Cancelled",
      date: "2026-06-15",
      eta: "-",
    },
  ]);

  const filtered = useMemo(() => {
    return orders.filter((o) => {
      const matchQuery =
        o.id.toLowerCase().includes(query.toLowerCase()) ||
        o.vendor.toLowerCase().includes(query.toLowerCase()) ||
        o.item.toLowerCase().includes(query.toLowerCase());

      const matchStatus = status === "All" || o.status === status;

      return matchQuery && matchStatus;
    });
  }, [query, status, orders]);

  const statusStyle = (s: POStatus) => {
    switch (s) {
      case "Approved":
        return "text-emerald-700 bg-emerald-500/10 border-emerald-500/20";
      case "Shipped":
        return "text-[#00682A] bg-[#00842B]/10 border-[#00842B]/20";
      case "Pending":
        return "text-amber-700 bg-yellow-500/10 border-yellow-500/20";
      case "Cancelled":
        return "text-red-700 bg-red-500/10 border-red-500/20";
    }
  };

  if (!mounted) return null;

  return (
    <main className="min-h-screen bg-[#EAF6EE] text-[#0B2E17] p-4 md:p-8">

      {/* HEADER */}
      <div className="mb-8 border-b border-[#CFE5D5] pb-5">
        <h1 className="text-2xl md:text-3xl font-black flex items-center gap-2">
          <ClipboardList className="text-[#00682A]" />
          Purchase Orders
        </h1>
        <p className="text-sm text-[#4B6355] mt-2">
          Procurement lifecycle, vendor orders & supply chain management
        </p>
      </div>

      {/* CONTROLS */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">

        <div className="flex items-center gap-2 px-4 py-3 rounded-2xl border border-[#CFE5D5] bg-white flex-1">
          <Search size={16} className="text-[#4B6355]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search PO, vendor, item..."
            className="bg-transparent outline-none w-full text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-2">

          {(["All", "Pending", "Approved", "Shipped", "Cancelled"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setStatus(f)}
              className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                status === f
                  ? "bg-[#00842B] text-white border-[#00842B] text-white"
                  : "bg-white border-[#CFE5D5] text-[#35523F] hover:bg-[#E3F4E8]"
              }`}
            >
              {f}
            </button>
          ))}

        </div>
      </div>

      {/* TABLE */}
      <div className="overflow-hidden rounded-3xl border border-[#CFE5D5] bg-white">

        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="bg-[#F2FAF5] text-[#4B6355] uppercase text-xs">
              <tr>
                <th className="p-4">PO ID</th>
                <th className="p-4">Vendor</th>
                <th className="p-4">Item</th>
                <th className="p-4">Amount</th>
                <th className="p-4">Status</th>
                <th className="p-4">Date</th>
                <th className="p-4">ETA</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E3F4E8]">

              {filtered.map((o) => (
                <tr key={o.id} className="hover:bg-[#F2FAF5] transition">

                  <td className="p-4 font-black text-[#00682A]">
                    {o.id}
                  </td>

                  <td className="p-4 text-[#1F3D2A]">
                    {o.vendor}
                  </td>

                  <td className="p-4 text-[#35523F]">
                    {o.item}
                  </td>

                  <td className="p-4 text-[#35523F]">
                    ${o.amount.toLocaleString()}
                  </td>

                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full border text-xs font-bold ${statusStyle(o.status)}`}>
                      {o.status}
                    </span>
                  </td>

                  <td className="p-4 flex items-center gap-2 text-[#35523F]">
                    <Calendar size={14} />
                    {o.date}
                  </td>

                  <td className="p-4 flex items-center gap-2 text-[#35523F]">
                    <Truck size={14} />
                    {o.eta}
                  </td>

                </tr>
              ))}

            </tbody>

          </table>

        </div>

      </div>

      {filtered.length === 0 && (
        <div className="text-center mt-10 text-[#6B8575]">
          No purchase orders found
        </div>
      )}

    </main>
  );
}