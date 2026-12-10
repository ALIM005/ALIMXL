"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Stat, num, today, useStore } from "../production/ui";
import { STAFF_KEY, seedStaff } from "../attendance/data";
import type { Staff } from "../attendance/data";
import { TSCFG_KEY, TS_KEY, addDays, seedConfig, seedSheets, totals, weekStartOf } from "./data";
import type { Sheet, TsConfig } from "./data";

const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });

const CATS = ["জমা", "পর্যালোচনা", "নিয়ম"] as const;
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
  { slug: "entry", icon: "📝", title: "Weekly Timesheet", desc: "সপ্তাহের ঘণ্টা প্রজেক্ট টাস্ক বা কোড ধরে লেখা ও জমা", cat: "জমা" },
  { slug: "approvals", icon: "✅", title: "Approvals", desc: "জমা দেওয়া টাইমশিট অনুমোদন বা ফেরত", cat: "পর্যালোচনা" },
  { slug: "reports", icon: "📊", title: "Time Reports", desc: "মাসের ঘণ্টা, ওভারটাইম ও প্রজেক্ট অনুযায়ী ভাগ", cat: "পর্যালোচনা" },
  { slug: "settings", icon: "⚙️", title: "Settings", desc: "সপ্তাহ শুরুর দিন, নিয়মিত ঘণ্টা ও দিনের সীমা", cat: "নিয়ম" },
];

export default function TimeSheetHubPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"সব" | Cat>("সব");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [sheets] = useStore<Sheet[]>(TS_KEY, seedSheets);
  const [cfg] = useStore<TsConfig>(TSCFG_KEY, seedConfig);
  const [staff] = useStore<Staff[]>(STAFF_KEY, seedStaff);

  const kpi = useMemo(() => {
    const week = weekStartOf(today(), cfg.weekStart);
    const last = addDays(week, -7);
    const mine = sheets.filter((s) => s.week === week);
    const t = mine.map((s) => totals(s.rows, cfg));
    return {
      pending: sheets.filter((s) => s.status === "Submitted").length,
      hours: t.reduce((s, x) => s + x.total, 0),
      ot: t.reduce((s, x) => s + x.overtime, 0),
      missing: staff.filter((p) => p.active && !sheets.some((s) => s.staff === p.id && s.week === last && (s.status === "Submitted" || s.status === "Approved"))).length,
    };
  }, [sheets, cfg, staff]);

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
        সাপ্তাহিক টাইমশিট লেখা, জমা, অনুমোদন ও ঘণ্টার রিপোর্ট এক জায়গায়। একটি পেজ বেছে নিন।
      </p>

      <div
        className="mt-4 rounded-xl border px-4 py-3 text-sm"
        style={{ background: "#FFF6D6", borderColor: "#F0D36B", ...tone("#6B4B00") }}
      >
        অনুমোদনের পর প্রজেক্ট টাস্কের ঘণ্টা নিজে থেকে Projects-এ চলে যায়, তাই দুবার লিখতে হয় না। Attendance-এর ঘড়ির সঙ্গে মিলিয়ে দেখা যায়। তথ্য এই ব্রাউজারেই থাকে (সার্ভারে নয়)।
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Waiting for approval" value={kpi.pending} />
        <Stat label="Hours this week" value={num(kpi.hours)} />
        <Stat label="Overtime this week" value={num(kpi.ot)} />
        <Stat label="Missing last week" value={kpi.missing} sub="no submitted timesheet" />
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
              href={i.href ?? `/business/time-sheet/${i.slug}`}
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
