"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { logActivity } from "../support/activity";
import { Stat, btnGhost, useStore } from "../production/ui";
import { SET_KEY, money, round2, seedSettings } from "../sales/data";
import type { Settings } from "../sales/data";
import { ACC_KEY, ENTRY_KEY, seedAccounts, seedEntries } from "../accounting/data";
import type { Account, Entry } from "../accounting/data";
import { ADV_KEY, PROFILE_KEY, RUN_KEY, runTotals, seedAdvances, seedProfiles, syncFromPayroll } from "./data";
import type { Advance, Profile, Run } from "./data";

const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });

const CATS = ["মাসিক", "সেটআপ"] as const;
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
  { slug: "runs", icon: "🧮", title: "Payroll Runs", desc: "মাসিক বেতন হিসাব, অনুমোদন, পেমেন্ট ও পে-স্লিপ", cat: "মাসিক" },
  { slug: "advances", icon: "💳", title: "Advances", desc: "অগ্রিম বেতন ও মাসিক কিস্তিতে কর্তন", cat: "মাসিক" },
  { slug: "profiles", icon: "👤", title: "Pay Profiles", desc: "মূল বেতন, ভাতা, ওভারটাইম হার, PF ও কর", cat: "সেটআপ" },
  { slug: "settings", icon: "⚙️", title: "Payroll Settings", desc: "দেরি-অনুপস্থিতির নিয়ম, PF হার ও আয়কর স্তর", cat: "সেটআপ" },
];

export default function PayrollHubPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"সব" | Cat>("সব");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [runs] = useStore<Run[]>(RUN_KEY, () => []);
  const [advances] = useStore<Advance[]>(ADV_KEY, seedAdvances);
  const [profiles] = useStore<Profile[]>(PROFILE_KEY, seedProfiles);
  const [entries, setEntries] = useStore<Entry[]>(ENTRY_KEY, seedEntries);
  const [accounts, setAccounts] = useStore<Account[]>(ACC_KEY, seedAccounts);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const m = (n: number) => money(settings.currency, n);

  const kpi = useMemo(() => {
    const last = [...runs].sort((a, b) => (a.month < b.month ? 1 : -1))[0];
    return {
      people: profiles.length,
      lastNet: last ? runTotals(last).net : 0,
      lastLabel: last ? `${last.month} - ${last.status}` : "no run yet",
      adv: round2(advances.reduce((s, a) => s + a.amount - a.recovered, 0)),
    };
  }, [runs, profiles, advances]);

  const syncBooks = () => {
    const created = syncFromPayroll(entries, runs, advances);
    if (created.length === 0) {
      window.alert("Nothing new to post. Approve a payroll run or add an advance first.");
      return;
    }
    if (!accounts.some((a) => a.code === "1300")) setAccounts((p) => [...p, { code: "1300", name: "Employee Advances", type: "Asset", active: true }]);
    setEntries((prev) => [...prev, ...created]);
    logActivity("Payroll", `Posted ${created.length} entries to accounting`);
    window.alert(`${created.length} entries posted to Accounting.`);
  };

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
        হাজিরা থেকে বেতন হিসাব, অনুমোদন, পে-স্লিপ ও অগ্রিম কর্তন এক জায়গায়। একটি পেজ বেছে নিন।
      </p>

      <div
        className="mt-4 rounded-xl border px-4 py-3 text-sm"
        style={{ background: "#FFF6D6", borderColor: "#F0D36B", ...tone("#6B4B00") }}
      >
        বেতন Attendance-এর কর্মী ও হাজিরা থেকে হিসাব হয়। আয়করের স্তরগুলো উদাহরণ, আপনার দেশের কর কর্তৃপক্ষের হার Settings-এ বসাতে হবে। ব্যাংকে বেতন পাঠানো এই সিস্টেমে হয় না। তথ্য এই ব্রাউজারেই থাকে (সার্ভারে নয়)।
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Staff with pay profile" value={kpi.people} />
        <Stat label="Latest net payroll" value={m(kpi.lastNet)} sub={kpi.lastLabel} />
        <Stat label="Advances outstanding" value={m(kpi.adv)} />
      </div>
      <div className="mt-3">
        <button type="button" className={btnGhost} onClick={syncBooks}>Post approved payroll and advances to accounting books</button>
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
              href={i.href ?? `/business/payroll/${i.slug}`}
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
