"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });
const HEADER_BG = "linear-gradient(90deg,#003A14 0%,#006228 55%,#00842B 100%)";

interface Item {
  slug: string;
  icon: string;
  title: string;
  desc: string;
}
interface Group {
  title: string;
  items: Item[];
}

const GROUPS: Group[] = [
  {
    title: "মানুষ",
    items: [
      { slug: "employees", icon: "👥", title: "Employees", desc: "কর্মীর মাস্টার তথ্য, সেকশন ও ফিল্ড" },
      { slug: "employee-profile", icon: "🪪", title: "Employee Profile", desc: "একজন কর্মীর পূর্ণ প্রোফাইল" },
      { slug: "id-card-generator", icon: "🆔", title: "ID Card Generator", desc: "কর্মীর আইডি কার্ড তৈরি ও প্রিভিউ" },
    ],
  },
  {
    title: "চাকরির ধাপ",
    items: [
      { slug: "contracts", icon: "📄", title: "Contracts", desc: "চুক্তির রেজিস্টার ও নবায়ন" },
      { slug: "performance", icon: "📈", title: "Performance", desc: "KPI স্কোর ও মূল্যায়ন" },
      { slug: "promotions", icon: "🏅", title: "Promotions", desc: "পদোন্নতির তালিকা ও অনুমোদন" },
      { slug: "disciplinary-actions", icon: "⚖️", title: "Disciplinary Actions", desc: "শৃঙ্খলা-মামলার রেজিস্টার" },
    ],
  },
  {
    title: "ছুটি ও হাজিরা",
    items: [
      { slug: "leave-management", icon: "🌴", title: "Leave Management", desc: "ছুটির আবেদন, অনুমোদন ও বাতিল" },
      { slug: "attendance", icon: "🕒", title: "Attendance", desc: "বায়োমেট্রিক হাজিরার ফিড" },
    ],
  },
  {
    title: "টুল",
    items: [
      { slug: "scanner", icon: "📠", title: "Universal Scanner", desc: "স্ক্যান বা আপলোড করা ফাইল সংশ্লিষ্ট মডিউলে পাঠানো" },
    ],
  },
];

export default function HrHubPage() {
  const [q, setQ] = useState("");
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
  const groups = useMemo(
    () =>
      GROUPS.map((g) => ({
        ...g,
        items: term
          ? g.items.filter((i) => `${i.title} ${i.desc} ${i.slug}`.toLowerCase().includes(term))
          : g.items,
      })).filter((g) => g.items.length > 0),
    [term],
  );

  return (
    <div className="min-h-dvh" style={{ background: "#EAF6EE" }}>
      <header style={{ background: HEADER_BG, borderBottom: "3px solid #F5B800" }}>
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 py-2.5">
          <Link
            href="/business"
            className="rounded-full border border-white/30 bg-white/10 px-4 py-1.5 text-sm font-semibold hover:bg-white/20"
            style={tone("#FFFFFF")}
          >
            ← ALIMXL Business
          </Link>
          <div
            className="flex h-10 w-10 items-center justify-center rounded-lg text-sm font-black"
            style={{ background: "#FFD23F", ...tone("#1A3A00") }}
          >
            HR
          </div>
          <div>
            <div className="text-lg font-extrabold leading-tight" style={tone("#FFFFFF")}>
              ALIMXL HR
            </div>
            <div className="text-[11px] font-semibold tracking-[0.18em]" style={tone("#BFE8CC")}>
              HUMAN RESOURCES WORKSPACE
            </div>
          </div>
        </div>
      </header>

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
          কর্মী, ছুটি, চুক্তি ও পদোন্নতির সব কাজ এক জায়গায়। একটি পেজ বেছে নিন।
        </p>

        <div
          className="mt-4 rounded-xl border px-4 py-3 text-sm"
          style={{ background: "#FFF6D6", borderColor: "#F0D36B", ...tone("#6B4B00") }}
        >
          এই পেজগুলো এখন নমুনা তথ্য দিয়ে চলছে। Employees বাদে বাকিগুলোর পরিবর্তন রিফ্রেশ দিলে মুছে যায়। আসল তথ্য সংরক্ষণ আলাদা কাজ।
        </div>

        {groups.length === 0 && (
          <p className="mt-8 text-center text-sm" style={tone("#35523F")}>
            কিছু পাওয়া যায়নি।
          </p>
        )}

        {groups.map((g) => (
          <section key={g.title} className="mt-7">
            <h2 className="mb-3 flex items-center gap-2 text-sm font-bold" style={tone("#0B2E17")}>
              <span className="h-4 w-1 rounded" style={{ background: "#F5B800" }} />
              {g.title}
              <span className="rounded-full bg-[#D6EBDC] px-2 py-0.5 text-xs font-semibold" style={tone("#35523F")}>
                {g.items.length}
              </span>
            </h2>
            <div className="grid auto-rows-fr gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {g.items.map((i) => (
                <Link
                  key={i.slug}
                  href={`/business/hr/${i.slug}`}
                  className="group flex h-full flex-col rounded-2xl border border-[#CFE5D5] bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-[#00842B] hover:shadow-lg"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex h-12 w-12 items-center justify-center rounded-xl text-2xl" style={{ background: "#E3F4E8" }}>
                      {i.icon}
                    </div>
                    <span className="text-lg opacity-0 transition group-hover:opacity-100" style={tone("#00842B")}>
                      →
                    </span>
                  </div>
                  <div className="mt-3 text-base font-bold" style={tone("#0B2E17")}>
                    {i.title}
                  </div>
                  <div className="mt-1 text-sm leading-snug" style={tone("#4B6355")}>
                    {i.desc}
                  </div>
                </Link>
              ))}
            </div>
          </section>
        ))}
      </main>
    </div>
  );
}
