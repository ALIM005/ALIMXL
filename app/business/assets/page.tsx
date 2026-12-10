"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Stat, today, useStore } from "../production/ui";
import { SET_KEY, money, seedSettings } from "../sales/data";
import type { Settings } from "../sales/data";
import { AST_KEY, MNT_KEY, daysBetween, nbvAt, nextService, seedAssets, seedMaintenance } from "./data";
import type { Asset, Maintenance } from "./data";

const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });

const CATS = ["হিসাব", "দেখভাল"] as const;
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
  { slug: "register", icon: "🏭", title: "Asset Register", desc: "সব সম্পদ, মূল্য, বর্তমান বই-মূল্য ও বিক্রি বা বাতিল", cat: "হিসাব" },
  { slug: "depreciation", icon: "📉", title: "Depreciation", desc: "মাসিক অবচয়, ১২ মাসের পূর্বাভাস ও হিসাবের খাতায় তোলা", cat: "হিসাব" },
  { slug: "maintenance", icon: "🛠️", title: "Maintenance", desc: "সার্ভিসের সূচি, মেরামতের খরচ ও বন্ধ থাকার সময়", cat: "দেখভাল" },
  { slug: "assignments", icon: "🔑", title: "Assignments", desc: "কার কাছে কোন সম্পদ, হাতবদলের ইতিহাস", cat: "দেখভাল" },
];

export default function AssetsHubPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"সব" | Cat>("সব");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [assets] = useStore<Asset[]>(AST_KEY, seedAssets);
  const [log] = useStore<Maintenance[]>(MNT_KEY, seedMaintenance);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const m = (n: number) => money(settings.currency, n);

  const kpi = useMemo(() => {
    const now = today();
    const live = assets.filter((a) => !a.disposal);
    return {
      count: live.length,
      nbv: live.reduce((s, a) => s + nbvAt(a, now.slice(0, 7)), 0),
      overdue: live.filter((a) => {
        const due = nextService(a, log);
        return due !== "" && due < now;
      }).length,
      warranty: live.filter((a) => a.warranty && a.warranty >= now && daysBetween(now, a.warranty) <= 60).length,
    };
  }, [assets, log]);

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
        সম্পদের তালিকা, অবচয়, রক্ষণাবেক্ষণ ও দায়িত্ব এক জায়গায়। একটি পেজ বেছে নিন।
      </p>

      <div
        className="mt-4 rounded-xl border px-4 py-3 text-sm"
        style={{ background: "#FFF6D6", borderColor: "#F0D36B", ...tone("#6B4B00") }}
      >
        অবচয় সিধা-রেখা বা দ্বিগুণ-হ্রাসমান পদ্ধতিতে হিসাব হয়, আর Depreciation পেজ থেকে Accounting-এর খাতায় তোলা যায়। অবচয়ের হার ও আয়ুষ্কাল আপনার দেশের আইন ও হিসাব-নীতি অনুযায়ী বসাতে হবে। তথ্য এই ব্রাউজারেই থাকে (সার্ভারে নয়)। নমুনা সম্পদ দেখানোর জন্য দেওয়া।
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Assets in use" value={kpi.count} />
        <Stat label="Net book value" value={m(kpi.nbv)} />
        <Stat label="Service overdue" value={kpi.overdue} />
        <Stat label="Warranty ends in 60 days" value={kpi.warranty} />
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
              href={i.href ?? `/business/assets/${i.slug}`}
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
