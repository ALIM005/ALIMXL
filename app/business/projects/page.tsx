"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Stat, today, useStore } from "../production/ui";
import { CFG_KEY, PROFILE_KEY, seedConfig, seedProfiles } from "../payroll/data";
import type { PayConfig, Profile } from "../payroll/data";
import { EXP_KEY, PRJ_KEY, TASK_KEY, TIME_KEY, evm, health, isLate, labourRate, projectCost, seedExpenses, seedProjects, seedTasks, seedTimes } from "./data";
import type { Expense, Project, Task, TimeEntry } from "./data";

const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });

const CATS = ["পরিকল্পনা", "কাজ", "খরচ"] as const;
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
  { slug: "list", icon: "📁", title: "Project Portfolio", desc: "সব প্রজেক্ট, অগ্রগতি, বাজেট বনাম খরচ ও স্বাস্থ্য", cat: "পরিকল্পনা" },
  { slug: "timeline", icon: "📆", title: "Timeline", desc: "টাস্কের গ্যান্ট চার্ট, আজকের রেখা ও শেষ তারিখ", cat: "পরিকল্পনা" },
  { slug: "board", icon: "🗂️", title: "Task Board", desc: "কানবান বোর্ড, নির্ভরতা ও দায়িত্বপ্রাপ্ত ব্যক্তি", cat: "কাজ" },
  { slug: "time", icon: "⏱️", title: "Time and Costs", desc: "ঘণ্টার হিসাব, খরচ, পূর্বাভাস ও মুনাফা", cat: "খরচ" },
];

export default function ProjectsHubPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"সব" | Cat>("সব");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [projects] = useStore<Project[]>(PRJ_KEY, seedProjects);
  const [tasks] = useStore<Task[]>(TASK_KEY, seedTasks);
  const [times] = useStore<TimeEntry[]>(TIME_KEY, seedTimes);
  const [exps] = useStore<Expense[]>(EXP_KEY, seedExpenses);
  const [profiles] = useStore<Profile[]>(PROFILE_KEY, seedProfiles);
  const [cfg] = useStore<PayConfig>(CFG_KEY, seedConfig);

  const kpi = useMemo(() => {
    const now = today();
    const active = projects.filter((p) => p.status === "Active");
    const red = active.filter((p) => {
      const cost = projectCost(p, tasks, times, exps, (s) => labourRate(s, profiles, cfg));
      return health(p, evm(p, tasks, cost.total, now), now) === "Red";
    });
    const ids = new Set(active.map((p) => p.id));
    return {
      active: active.length,
      red: red.length,
      late: tasks.filter((t) => ids.has(t.project) && isLate(t, now)).length,
      open: tasks.filter((t) => ids.has(t.project) && t.status !== "Done").length,
    };
  }, [projects, tasks, times, exps, profiles, cfg]);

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
        প্রজেক্ট পরিকল্পনা, টাস্ক বোর্ড, সময় ও খরচের হিসাব এক জায়গায়। একটি পেজ বেছে নিন।
      </p>

      <div
        className="mt-4 rounded-xl border px-4 py-3 text-sm"
        style={{ background: "#FFF6D6", borderColor: "#F0D36B", ...tone("#6B4B00") }}
      >
        ব্যক্তি ও ঘণ্টার খরচ Attendance ও Payroll-এর পে-প্রোফাইল থেকে আসে। তথ্য এই ব্রাউজারেই থাকে (সার্ভারে নয়)। নমুনা প্রজেক্ট ও টাস্ক দেখানোর জন্য দেওয়া।
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Active projects" value={kpi.active} />
        <Stat label="At risk" value={kpi.red} sub="behind schedule or over cost" />
        <Stat label="Late tasks" value={kpi.late} />
        <Stat label="Open tasks" value={kpi.open} />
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
              href={i.href ?? `/business/projects/${i.slug}`}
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
