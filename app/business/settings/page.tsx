"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Stat, useStore } from "../production/ui";
import { SET_KEY, seedSettings } from "../sales/data";
import type { Settings } from "../sales/data";
import { BIZ_KEY, BR_KEY, TAX_KEY, USR_KEY, seedBranches, seedProfile, seedTaxCodes, seedUsers } from "./data";
import type { BUser, Branch, Profile, TaxCode } from "./data";

const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });

const CATS = ["কোম্পানি", "মানুষ", "তথ্য"] as const;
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
  { slug: "company", icon: "🏢", title: "Company Profile", desc: "নাম, ঠিকানা, ট্যাক্স নম্বর ও অর্থবছর", cat: "কোম্পানি" },
  { slug: "tax", icon: "💱", title: "Tax and Currency", desc: "মুদ্রা, কর কোড, ডিফল্ট কর ও পরিশোধের সময়", cat: "কোম্পানি" },
  { slug: "branches", icon: "🏬", title: "Branches", desc: "অফিস ও শাখা, হেড অফিস ও দায়িত্বপ্রাপ্ত ব্যক্তি", cat: "মানুষ" },
  { slug: "users", icon: "👥", title: "Users and Roles", desc: "ব্যবহারকারী, রোল, শাখা ও অ্যাক্সেসের তালিকা", cat: "মানুষ" },
  { slug: "backup", icon: "💾", title: "Export and Import", desc: "কোম্পানির সেটিংসের ফাইল নামানো ও ফেরানো", cat: "তথ্য" },
];

export default function SettingsHubPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"সব" | Cat>("সব");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [profile] = useStore<Profile>(BIZ_KEY, seedProfile);
  const [branches] = useStore<Branch[]>(BR_KEY, seedBranches);
  const [users] = useStore<BUser[]>(USR_KEY, seedUsers);
  const [codes] = useStore<TaxCode[]>(TAX_KEY, seedTaxCodes);

  const checks = useMemo(() => {
    const list = [
      { label: "Company name", done: settings.company.trim().length > 0, href: "/business/settings/company" },
      { label: "Address", done: settings.address.trim().length > 0, href: "/business/settings/company" },
      { label: "Tax registration number", done: settings.taxNo.trim().length > 0, href: "/business/settings/company" },
      { label: "Phone or email", done: profile.phone.trim().length > 0 || profile.email.trim().length > 0, href: "/business/settings/company" },
      { label: "A default tax code", done: codes.some((c) => c.def && c.active), href: "/business/settings/tax" },
      { label: "A head office", done: branches.some((b) => b.head && b.active), href: "/business/settings/branches" },
      { label: "An active owner with a real email", done: users.some((u) => u.role === "R-1001" && u.status === "Active" && !u.email.endsWith("@example.com")), href: "/business/settings/users" },
    ];
    return { list, done: list.filter((c) => c.done).length };
  }, [settings, profile, branches, users, codes]);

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
        কোম্পানির নাম, মুদ্রা, কর, শাখা ও ব্যবহারকারী এক জায়গায়। এখানকার নাম, ঠিকানা, মুদ্রা ও কর অন্য সব সেকশন পড়ে। একটি পেজ বেছে নিন।
      </p>

      <div
        className="mt-4 rounded-xl border px-4 py-3 text-sm"
        style={{ background: "#FFF6D6", borderColor: "#F0D36B", ...tone("#6B4B00") }}
      >
        তথ্য এই ব্রাউজারেই থাকে (সার্ভারে নয়)। ব্যবহারকারীর তালিকা কেবল রেকর্ড, এটি লগইন অ্যাকাউন্ট বানায় না। শাখা এখন শুধু তালিকা, অন্য সেকশনের তথ্য শাখা অনুযায়ী ভাগ হয় না।
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Setup complete" value={`${Math.round((checks.done / checks.list.length) * 100)}%`} sub={`${checks.done} of ${checks.list.length} steps`} />
        <Stat label="Currency" value={settings.currency} sub={`default tax ${settings.taxRate}%, terms ${settings.termsDays} days`} />
        <Stat label="Branches" value={branches.filter((b) => b.active).length} />
        <Stat label="Active users" value={users.filter((u) => u.status === "Active").length} />
      </div>

      {checks.done < checks.list.length && (
        <div className="mt-4 rounded-2xl border border-[#CFE5D5] bg-white p-4">
          <p className="mb-2 text-sm font-black text-[#0B2E17]">Still to do</p>
          <ul className="flex flex-wrap gap-2">
            {checks.list.filter((c) => !c.done).map((c) => (
              <li key={c.label}><Link href={c.href} className="inline-block rounded-full border border-amber-300 bg-amber-50 px-3 py-1 text-sm font-semibold text-amber-800">{c.label}</Link></li>
            ))}
          </ul>
        </div>
      )}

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
              href={i.href ?? `/business/settings/${i.slug}`}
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
