"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import {
  Truck,
  Package,
  MapPin,
  Calendar,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Search,
  Filter,
} from "lucide-react";

interface Shipment {
  id: string;
  carrier: string;
  destination: string;
  status: "In Transit" | "Delivered" | "Delayed";
  eta: string;
}

export default function LogisticsPage() {
  const mounted = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Shipment["status"] | "All">("All");

  const [shipments] = useState<Shipment[]>([
    {
      id: "SHIP-1001",
      carrier: "Global Express",
      destination: "Riyadh Warehouse",
      status: "In Transit",
      eta: "2026-06-30",
    },
    {
      id: "SHIP-1002",
      carrier: "FastTrack Logistics",
      destination: "Jeddah Hub",
      status: "Delivered",
      eta: "2026-06-27",
    },
    {
      id: "SHIP-1003",
      carrier: "Desert Cargo",
      destination: "Dammam Branch",
      status: "Delayed",
      eta: "2026-07-02",
    },
  ]);

  const filtered = useMemo(() => {
    return shipments.filter((s) => {
      const matchQuery =
        s.id.toLowerCase().includes(query.toLowerCase()) ||
        s.carrier.toLowerCase().includes(query.toLowerCase()) ||
        s.destination.toLowerCase().includes(query.toLowerCase());

      const matchFilter = filter === "All" || s.status === filter;

      return matchQuery && matchFilter;
    });
  }, [query, filter, shipments]);

  const statusStyle = (status: Shipment["status"]) => {
    switch (status) {
      case "Delivered":
        return "text-emerald-700 bg-emerald-500/10 border-emerald-500/20";
      case "In Transit":
        return "text-[#00682A] bg-[#00842B]/10 border-[#00842B]/20";
      case "Delayed":
        return "text-red-700 bg-red-500/10 border-red-500/20";
    }
  };

  if (!mounted) return null;

  return (
    <main className="min-h-screen bg-[#EAF6EE] text-[#0B2E17] p-4 md:p-8">

      {/* HEADER */}
      <div className="mb-8 border-b border-[#CFE5D5] pb-5">
        <h1 className="text-2xl md:text-3xl font-black flex items-center gap-2">
          <Truck className="text-[#00682A]" />
          Logistics & Shipment Tracking
        </h1>
        <p className="text-sm text-[#4B6355] mt-2">
          Real-time shipment monitoring, carrier tracking & delivery analytics
        </p>
      </div>

      {/* CONTROLS */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">

        <div className="flex items-center gap-2 px-4 py-3 rounded-2xl border border-[#CFE5D5] bg-white flex-1">
          <Search size={16} className="text-[#4B6355]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search shipment, carrier, destination..."
            className="bg-transparent outline-none w-full text-sm"
          />
        </div>

        <div className="flex flex-wrap gap-2">

          {(["All", "In Transit", "Delivered", "Delayed"] as const).map((f) => (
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
                <th className="p-4">Shipment ID</th>
                <th className="p-4">Carrier</th>
                <th className="p-4">Destination</th>
                <th className="p-4">Status</th>
                <th className="p-4">ETA</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-[#E3F4E8]">

              {filtered.map((s) => (
                <tr
                  key={s.id}
                  className="hover:bg-[#F2FAF5] transition"
                >

                  <td className="p-4 font-black text-[#00682A]">
                    {s.id}
                  </td>

                  <td className="p-4 text-[#1F3D2A]">
                    {s.carrier}
                  </td>

                  <td className="p-4 flex items-center gap-2 text-[#35523F]">
                    <MapPin size={14} />
                    {s.destination}
                  </td>

                  <td className="p-4">
                    <span
                      className={`px-3 py-1 rounded-full border text-xs font-bold ${statusStyle(
                        s.status
                      )}`}
                    >
                      {s.status}
                    </span>
                  </td>

                  <td className="p-4 flex items-center gap-2 text-[#35523F]">
                    <Calendar size={14} />
                    {s.eta}
                  </td>

                </tr>
              ))}

            </tbody>

          </table>

        </div>

      </div>

      {/* EMPTY STATE */}
      {filtered.length === 0 && (
        <div className="text-center mt-10 text-[#6B8575]">
          No shipments found
        </div>
      )}

    </main>
  );
}