"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });

const CATS = ["স্টক", "সরবরাহ"] as const;
type Cat = (typeof CATS)[number];

interface Item {
  slug: string;
  icon: string;
  title: string;
  desc: string;
  cat: Cat;
}

const ITEMS: Item[] = [
  { slug: "stock", icon: "📦", title: "Stock Overview", desc: "সব পণ্যের তালিকা, সার্চ ও স্টকের অবস্থা", cat: "স্টক" },
  { slug: "warehouse", icon: "🏭", title: "Warehouse", desc: "গুদাম, শেলফের অবস্থান ও মজুত", cat: "স্টক" },
  { slug: "live-stock-tracking", icon: "📡", title: "Live Stock Tracking", desc: "স্টকের লাইভ ওঠানামা", cat: "স্টক" },
  { slug: "qr-barcode-scanner", icon: "🔳", title: "QR / Barcode Scanner", desc: "ক্যামেরা দিয়ে কোড স্ক্যান", cat: "স্টক" },
  { slug: "suppliers", icon: "🤝", title: "Suppliers", desc: "সরবরাহকারীর তালিকা ও তথ্য", cat: "সরবরাহ" },
  { slug: "purchase-orders", icon: "🧾", title: "Purchase Orders", desc: "ক্রয়ের অর্ডার ও অবস্থা", cat: "সরবরাহ" },
  { slug: "logistics", icon: "🚚", title: "Logistics", desc: "পরিবহন ও চালান", cat: "সরবরাহ" },
  { slug: "delivery-tracking", icon: "📍", title: "Delivery Tracking", desc: "ডেলিভারির অগ্রগতি", cat: "সরবরাহ" },
];

export default function InventoryHubPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"সব" | Cat>("সব");
  const inputRef = useRef<HTMLInputElement | null>(null);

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
        পণ্য, গুদাম, সরবরাহকারী ও ডেলিভারির সব কাজ এক জায়গায়। একটি পেজ বেছে নিন।
      </p>

      <div
        className="mt-4 rounded-xl border px-4 py-3 text-sm"
        style={{ background: "#FFF6D6", borderColor: "#F0D36B", ...tone("#6B4B00") }}
      >
        এই পেজগুলো এখন নমুনা তথ্য দিয়ে চলছে। পরিবর্তন রিফ্রেশ দিলে মুছে যায়। আসল তথ্য সংরক্ষণ আলাদা কাজ।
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
              href={`/business/inventory/${i.slug}`}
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
