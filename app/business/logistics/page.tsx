"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Stat, today, useStore } from "../production/ui";
import { SET_KEY, money, seedSettings } from "../sales/data";
import type { Settings } from "../sales/data";
import { DLV_KEY, ITEM_KEY, MOVE_KEY, isFinal, onHand, seedDeliveries, seedItems, seedMoves } from "./data";
import type { Delivery, Item as StockItem, Move } from "./data";

const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });

const CATS = ["স্টক", "ডেলিভারি", "গুদাম"] as const;
type Cat = (typeof CATS)[number];

interface Item {
  slug: string;
  icon: string;
  title: string;
  desc: string;
  cat: Cat;
  href?: string;
}

const ITEMS: Item[] = [
  { slug: "stock", icon: "📦", title: "Live Stock", desc: "গুদাম অনুযায়ী মজুত, রিঅর্ডার সতর্কতা ও মজুতের মূল্য", cat: "স্টক" },
  { slug: "movements", icon: "🔁", title: "Stock Movements", desc: "গ্রহণ, ইস্যু, স্থানান্তর ও গণনা, স্থায়ী খাতা", cat: "স্টক" },
  { slug: "scanner", icon: "📷", title: "Scanner", desc: "বারকোড বা QR স্ক্যান করে সঙ্গে সঙ্গে মজুত বদলানো", cat: "স্টক" },
  { slug: "deliveries", icon: "🚚", title: "Deliveries", desc: "ডেলিভারি ট্র্যাকিং, প্রমাণপত্র ও ফেরত", cat: "ডেলিভারি" },
  { slug: "warehouses", icon: "🏬", title: "Warehouses", desc: "গুদামের তালিকা ও কোথায় কত মজুত", cat: "গুদাম" },
];

export default function LogisticsHubPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"সব" | Cat>("সব");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [items] = useStore<StockItem[]>(ITEM_KEY, seedItems);
  const [moves] = useStore<Move[]>(MOVE_KEY, seedMoves);
  const [dls] = useStore<Delivery[]>(DLV_KEY, seedDeliveries);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const m = (n: number) => money(settings.currency, n);

  const kpi = useMemo(() => {
    const now = today();
    const totals = items.map((i) => ({ i, qty: onHand(moves, i.id) }));
    return {
      value: totals.reduce((s, t) => s + t.qty * t.i.cost, 0),
      low: totals.filter((t) => t.qty <= t.i.reorder).length,
      active: dls.filter((d) => !isFinal(d.status) && d.status !== "Failed").length,
      late: dls.filter((d) => !isFinal(d.status) && d.eta < now).length,
    };
  }, [items, moves, dls]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const term = q.trim().toLowerCase();
  const shown = useMemo(
    () =>
      ITEMS.filter((i) => (cat === "সব" || i.cat === cat) && (!term || `${i.title} ${i.desc} ${i.slug}`.toLowerCase().includes(term))),
    [cat, term],
  );
  const cols = shown.length > 0 && shown.length % 5 === 0 ? "lg:grid-cols-5" : "lg:grid-cols-4";

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <div className="flex items-center gap-3 rounded-full border-2 border-[#BFDDC8] bg-white px-5 py-3 shadow-sm focus-within:border-[#00842B]">
        <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" fill="none" stroke="#00842B" strokeWidth="2.4" strokeLinecap="round">
          <circle cx="11" cy="11" r="7" />
          <path d="m20 20-3.5-3.5" />
        </svg>
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="পেজ খুঁজুন... (Ctrl+K)"
          dir="auto"
          className="w-full bg-transparent text-base outline-none"
          style={tone("#0B2E17")}
        />
      </div>
      <p className="mt-2 text-sm" style={tone("#35523F")}>
        মজুত, গুদাম, স্ক্যানার ও ডেলিভারির কাজ এক জায়গায়। একটি পেজ বেছে নিন।
      </p>

      <div
        className="mt-4 rounded-xl border px-4 py-3 text-sm"
        style={{ background: "#FFF6D6", borderColor: "#F0D36B", ...tone("#6B4B00") }}
      >
        মজুতের প্রতিটি পরিবর্তন স্থায়ী খাতায় লেখা হয়। মজুতের মূল্য হিসাবের খাতায় যায় না, কারণ ক্রয়ের বিল আগেই সেটা তোলে। তথ্য এই ব্রাউজারেই থাকে (সার্ভারে নয়)। নমুনা পণ্য ও ডেলিভারি দেখানোর জন্য দেওয়া।
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Stock value" value={m(kpi.value)} sub="at average cost" />
        <Stat label="Low or out of stock" value={kpi.low} />
        <Stat label="Deliveries on the way" value={kpi.active} />
        <Stat label="Late deliveries" value={kpi.late} />
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-2">
        {(["সব", ...CATS] as const).map((c) => {
          const active = cat === c;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className="rounded-full border px-4 py-1.5 text-sm font-semibold transition"
              style={{
                background: active ? "#00842B" : "#FFFFFF",
                borderColor: active ? "#00842B" : "#BFDDC8",
                ...tone(active ? "#FFFFFF" : "#0B2E17"),
              }}
            >
              {c}
            </button>
          );
        })}
        <span className="ml-auto text-sm" style={tone("#35523F")}>
          {shown.length} টি পেজ
        </span>
      </div>

      {shown.length === 0 ? (
        <p className="mt-10 text-center text-sm" style={tone("#35523F")}>
          কিছু পাওয়া যায়নি।
        </p>
      ) : (
        <div className={`mt-4 grid auto-rows-fr gap-4 sm:grid-cols-2 ${cols}`}>
          {shown.map((i) => (
            <Link
              key={i.slug}
              href={i.href ?? `/business/logistics/${i.slug}`}
              className="group flex h-full flex-col rounded-2xl border border-[#CFE5D5] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#00842B] hover:shadow-lg"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl" style={{ background: "#E3F4E8" }}>
                {i.icon}
              </div>
              <div className="mt-3 text-base font-bold" style={tone("#0B2E17")}>
                {i.title}
              </div>
              <div className="mt-1 text-sm leading-snug" style={tone("#4B6355")}>
                {i.desc}
              </div>
              <div className="mt-auto flex items-center justify-between pt-3">
                <span className="rounded-full bg-[#E3F4E8] px-2.5 py-0.5 text-xs font-semibold" style={tone("#00682A")}>
                  {i.cat}
                </span>
                <span className="text-lg opacity-0 transition group-hover:opacity-100" style={tone("#00842B")}>
                  →
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  );
}
