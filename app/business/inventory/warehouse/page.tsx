"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import {
  Warehouse,
  Boxes,
  Search,
  PackageCheck,
  AlertTriangle,
  TrendingUp,
  MapPin,
  Layers,
  ScanLine,
} from "lucide-react";

interface InventoryItem {
  id: string;
  name: string;
  sku: string;
  location: string;
  stock: number;
  threshold: number;
  status: "In Stock" | "Low Stock" | "Out of Stock";
}

export default function WarehousePage() {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<
    "All" | InventoryItem["status"]
  >("All");

  const [items] = useState<InventoryItem[]>([
    {
      id: "WH-1001",
      name: "Office Chair Premium",
      sku: "OC-8891",
      location: "Aisle 3 - Shelf B",
      stock: 120,
      threshold: 20,
      status: "In Stock",
    },
    {
      id: "WH-1002",
      name: "Laptop Dell i7",
      sku: "DL-7712",
      location: "Aisle 1 - Shelf A",
      stock: 8,
      threshold: 15,
      status: "Low Stock",
    },
    {
      id: "WH-1003",
      name: "Printer Ink Cartridge",
      sku: "INK-5520",
      location: "Aisle 4 - Shelf D",
      stock: 0,
      threshold: 10,
      status: "Out of Stock",
    },
    {
      id: "WH-1004",
      name: "Office Desk",
      sku: "DSK-4401",
      location: "Aisle 2 - Shelf C",
      stock: 45,
      threshold: 10,
      status: "In Stock",
    },
  ]);

  const filtered = useMemo(() => {
    return items.filter((i) => {
      const matchQuery =
        i.name.toLowerCase().includes(query.toLowerCase()) ||
        i.sku.toLowerCase().includes(query.toLowerCase()) ||
        i.location.toLowerCase().includes(query.toLowerCase());

      const matchFilter = filter === "All" || i.status === filter;

      return matchQuery && matchFilter;
    });
  }, [query, filter, items]);

  const statusStyle = (status: InventoryItem["status"]) => {
    switch (status) {
      case "In Stock":
        return "text-emerald-700 bg-emerald-500/10 border-emerald-500/20";
      case "Low Stock":
        return "text-amber-700 bg-yellow-500/10 border-yellow-500/20";
      case "Out of Stock":
        return "text-red-700 bg-red-500/10 border-red-500/20";
    }
  };

  const stats = useMemo(() => {
    return {
      total: items.length,
      low: items.filter((i) => i.status === "Low Stock").length,
      out: items.filter((i) => i.status === "Out of Stock").length,
    };
  }, [items]);

  if (!mounted) return null;

  return (
    <main className="min-h-screen bg-[#EAF6EE] text-[#0B2E17] p-4 md:p-8">

      {/* HEADER */}
      <div className="mb-8 border-b border-[#CFE5D5] pb-5">
        <h1 className="text-2xl md:text-3xl font-black flex items-center gap-2">
          <Warehouse className="text-[#00682A]" />
          Warehouse Management
        </h1>
        <p className="text-sm text-[#4B6355] mt-2">
          Inventory control, stock tracking & warehouse operations dashboard
        </p>
      </div>

      {/* STATS */}
      <div className="grid grid-cols-3 gap-3 mb-6">

        <div className="p-4 rounded-2xl border border-[#CFE5D5] bg-white text-center">
          <p className="text-xs text-[#4B6355]">Total Items</p>
          <p className="text-xl font-black">{stats.total}</p>
        </div>

        <div className="p-4 rounded-2xl border border-yellow-500/20 bg-yellow-500/10 text-center">
          <p className="text-xs text-amber-700">Low Stock</p>
          <p className="text-xl font-black text-amber-700">{stats.low}</p>
        </div>

        <div className="p-4 rounded-2xl border border-red-500/20 bg-red-500/10 text-center">
          <p className="text-xs text-red-700">Out of Stock</p>
          <p className="text-xl font-black text-red-700">{stats.out}</p>
        </div>

      </div>

      {/* CONTROLS */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">

        <div className="flex items-center gap-2 px-4 py-3 rounded-2xl border border-[#CFE5D5] bg-white flex-1">
          <Search size={16} className="text-[#4B6355]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search item, SKU, location..."
            className="bg-transparent outline-none w-full text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-2">

          {(["All", "In Stock", "Low Stock", "Out of Stock"] as const).map(
            (f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition ${
                  filter === f
                    ? "bg-[#00842B] text-white border-[#00842B] text-white"
                    : "bg-white border-[#CFE5D5] text-[#35523F] hover:bg-[#E3F4E8]"
                }`}
              >
                {f}
              </button>
            )
          )}

        </div>
      </div>

      {/* TABLE */}
      <div className="overflow-hidden rounded-3xl border border-[#CFE5D5] bg-white">

        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="bg-[#F2FAF5] text-[#4B6355] uppercase text-xs">
              <tr>
                <th className="p-4">Item</th>
                <th className="p-4">SKU</th>
                <th className="p-4">Location</th>
                <th className="p-4">Stock</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E3F4E8]">

              {filtered.map((i) => (
                <tr key={i.id} className="hover:bg-[#F2FAF5] transition">

                  <td className="p-4">
                    <div className="font-black text-[#00682A] flex items-center gap-2">
                      <Boxes size={14} />
                      {i.name}
                    </div>
                    <div className="text-xs text-[#6B8575]">{i.id}</div>
                  </td>

                  <td className="p-4 text-[#35523F]">{i.sku}</td>

                  <td className="p-4 flex items-center gap-2 text-[#35523F]">
                    <MapPin size={14} />
                    {i.location}
                  </td>

                  <td className="p-4">
                    <div className="flex items-center gap-2">
                      <TrendingUp size={14} className="text-[#4B6355]" />
                      <span className="font-bold">{i.stock}</span>
                    </div>
                  </td>

                  <td className="p-4">
                    <span
                      className={`px-3 py-1 rounded-full border text-xs font-bold ${statusStyle(
                        i.status
                      )}`}
                    >
                      {i.status}
                    </span>
                  </td>

                </tr>
              ))}

            </tbody>

          </table>

        </div>

      </div>

      {filtered.length === 0 && (
        <div className="text-center mt-10 text-[#6B8575]">
          No inventory items found
        </div>
      )}

    </main>
  );
}