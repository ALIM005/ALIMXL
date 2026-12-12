"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import {
  Users,
  Search,
  Phone,
  Mail,
  Star,
  TrendingUp,
  Package,
  BadgeCheck,
  AlertTriangle,
  Building2,
} from "lucide-react";

interface Supplier {
  id: string;
  name: string;
  email: string;
  phone: string;
  category: string;
  rating: number;
  status: "Active" | "Inactive" | "Pending";
  performance: number;
}

export default function SupplierManagementPage() {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"All" | Supplier["status"]>("All");

  const [suppliers] = useState<Supplier[]>([
    {
      id: "SUP-1001",
      name: "Al Noor Supplies",
      email: "contact@alnoor.com",
      phone: "+966 55 123 4567",
      category: "Office Supplies",
      rating: 4.8,
      status: "Active",
      performance: 92,
    },
    {
      id: "SUP-1002",
      name: "Desert Tech Vendors",
      email: "info@deserttech.com",
      phone: "+966 50 987 6543",
      category: "Electronics",
      rating: 4.5,
      status: "Active",
      performance: 88,
    },
    {
      id: "SUP-1003",
      name: "Riyadh Industrial Co.",
      email: "sales@riyadhind.com",
      phone: "+966 54 222 8899",
      category: "Industrial Tools",
      rating: 3.9,
      status: "Pending",
      performance: 74,
    },
    {
      id: "SUP-1004",
      name: "Global Office Hub",
      email: "support@globaloffice.com",
      phone: "+966 56 111 2233",
      category: "Furniture",
      rating: 4.2,
      status: "Inactive",
      performance: 65,
    },
  ]);

  const filtered = useMemo(() => {
    return suppliers.filter((s) => {
      const matchQuery =
        s.name.toLowerCase().includes(query.toLowerCase()) ||
        s.email.toLowerCase().includes(query.toLowerCase()) ||
        s.category.toLowerCase().includes(query.toLowerCase());

      const matchFilter = filter === "All" || s.status === filter;

      return matchQuery && matchFilter;
    });
  }, [query, filter, suppliers]);

  const statusStyle = (status: Supplier["status"]) => {
    switch (status) {
      case "Active":
        return "text-emerald-700 bg-emerald-500/10 border-emerald-500/20";
      case "Inactive":
        return "text-red-700 bg-red-500/10 border-red-500/20";
      case "Pending":
        return "text-amber-700 bg-yellow-500/10 border-yellow-500/20";
    }
  };

  const performanceColor = (p: number) => {
    if (p >= 85) return "text-emerald-700";
    if (p >= 70) return "text-amber-700";
    return "text-red-700";
  };

  if (!mounted) return null;

  return (
    <main className="min-h-screen bg-[#EAF6EE] text-[#0B2E17] p-4 md:p-8">

      {/* HEADER */}
      <div className="mb-8 border-b border-[#CFE5D5] pb-5">
        <h1 className="text-2xl md:text-3xl font-black flex items-center gap-2">
          <Users className="text-[#00682A]" />
          Supplier Management
        </h1>
        <p className="text-sm text-[#4B6355] mt-2">
          Vendor database, contracts & performance analytics
        </p>
      </div>

      {/* CONTROLS */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">

        <div className="flex items-center gap-2 px-4 py-3 rounded-2xl border border-[#CFE5D5] bg-white flex-1">
          <Search size={16} className="text-[#4B6355]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search supplier, email, category..."
            className="bg-transparent outline-none w-full text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-2">

          {(["All", "Active", "Pending", "Inactive"] as const).map((f) => (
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
          ))}

        </div>
      </div>

      {/* TABLE */}
      <div className="overflow-hidden rounded-3xl border border-[#CFE5D5] bg-white">

        <div className="overflow-x-auto">

          <table className="w-full text-left text-sm">

            <thead className="bg-[#F2FAF5] text-[#4B6355] uppercase text-xs">
              <tr>
                <th className="p-4">Supplier</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Category</th>
                <th className="p-4">Rating</th>
                <th className="p-4">Performance</th>
                <th className="p-4">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E3F4E8]">

              {filtered.map((s) => (
                <tr key={s.id} className="hover:bg-[#F2FAF5] transition">

                  <td className="p-4">
                    <div className="font-black text-[#00682A] flex items-center gap-2">
                      <Building2 size={14} />
                      {s.name}
                    </div>
                    <div className="text-xs text-[#6B8575]">{s.id}</div>
                  </td>

                  <td className="p-4 text-[#35523F] space-y-1">
                    <div className="flex items-center gap-2 text-xs">
                      <Mail size={12} />
                      {s.email}
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <Phone size={12} />
                      {s.phone}
                    </div>
                  </td>

                  <td className="p-4 text-[#35523F]">{s.category}</td>

                  <td className="p-4 flex items-center gap-1 text-amber-700">
                    <Star size={14} />
                    {s.rating}
                  </td>

                  <td className={`p-4 font-bold ${performanceColor(s.performance)}`}>
                    {s.performance}%
                  </td>

                  <td className="p-4">
                    <span className={`px-3 py-1 rounded-full border text-xs font-bold ${statusStyle(s.status)}`}>
                      {s.status}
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
          No suppliers found
        </div>
      )}

    </main>
  );
}