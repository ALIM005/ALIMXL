"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { logActivity } from "../support/activity";
import { Stat, btnGhost, today, useStore } from "../production/ui";
import { INV_KEY, SET_KEY, money, seedInvoices, seedSettings } from "../sales/data";
import type { Invoice, Settings } from "../sales/data";
import { ACC_KEY, ENTRY_KEY, balances, round2, seedAccounts, seedEntries, sideBalance, syncFromSales } from "./data";
import type { Account, Entry } from "./data";

const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });

const CATS = ["দৈনন্দিন", "খাতা", "রিপোর্ট"] as const;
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
  { slug: "transactions", icon: "💸", title: "Income & Expense", desc: "আয়-ব্যয় এক ধাপে লিখুন, জার্নাল নিজে তৈরি হয়", cat: "দৈনন্দিন" },
  { slug: "journal", icon: "📒", title: "Journal", desc: "ডেবিট-ক্রেডিট এন্ট্রি, রিভার্স করার সুবিধা সহ", cat: "দৈনন্দিন" },
  { slug: "accounts", icon: "🗂️", title: "Chart of Accounts", desc: "সম্পদ, দায়, মূলধন, আয় ও ব্যয়ের খাত", cat: "খাতা" },
  { slug: "ledger", icon: "📖", title: "General Ledger", desc: "যেকোনো খাতের সব লেনদেন ও চলতি ব্যালেন্স", cat: "খাতা" },
  { slug: "trial-balance", icon: "⚖️", title: "Trial Balance", desc: "সব খাতের ডেবিট-ক্রেডিট মিল যাচাই", cat: "রিপোর্ট" },
  { slug: "statements", icon: "📈", title: "Financial Statements", desc: "লাভ-ক্ষতির হিসাব ও ব্যালেন্স শিট", cat: "রিপোর্ট" },
];

export default function AccountingHubPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"সব" | Cat>("সব");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [accounts] = useStore<Account[]>(ACC_KEY, seedAccounts);
  const [entries, setEntries] = useStore<Entry[]>(ENTRY_KEY, seedEntries);
  const [invoices] = useStore<Invoice[]>(INV_KEY, seedInvoices);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const m = (n: number) => money(settings.currency, n);

  const kpi = useMemo(() => {
    const side = (b: ReturnType<typeof balances>, code: string) => {
      const a = accounts.find((x) => x.code === code);
      const v = b.get(code) ?? { debit: 0, credit: 0 };
      return a ? sideBalance(a.type, v.debit, v.credit) : 0;
    };
    const all = balances(entries);
    const month = today().slice(0, 7);
    const mb = balances(entries, `${month}-01`, `${month}-31`);
    let net = 0;
    for (const a of accounts) {
      if (a.type === "Income") net += side(mb, a.code);
      if (a.type === "Expense") net -= side(mb, a.code);
    }
    return { cash: round2(side(all, "1010") + side(all, "1020")), ar: side(all, "1100"), ap: side(all, "2010"), net: round2(net) };
  }, [accounts, entries]);

  const syncSales = () => {
    const { created, marks } = syncFromSales(entries, invoices, today());
    if (created.length === 0) {
      window.alert("Nothing new to post from Sales.");
      return;
    }
    setEntries((prev) => [...prev.map((e) => (marks[e.id] ? { ...e, reversedBy: marks[e.id] } : e)), ...created]);
    logActivity("Accounting", `Posted ${created.length} entries from Sales`);
    window.alert(`${created.length} entries posted from Sales.`);
  };

  const clearAll = () => {
    if (window.confirm("Delete ALL journal entries (including the samples)? This cannot be undone.")) {
      setEntries([]);
      logActivity("Accounting", "All journal entries cleared");
    }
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
        ডাবল-এন্ট্রি হিসাব: আয়-ব্যয়, জার্নাল, খাতা ও আর্থিক বিবরণী এক জায়গায়। একটি পেজ বেছে নিন।
      </p>

      <div
        className="mt-4 rounded-xl border px-4 py-3 text-sm"
        style={{ background: "#FFF6D6", borderColor: "#F0D36B", ...tone("#6B4B00") }}
      >
        হিসাবের তথ্য এই ব্রাউজারেই সংরক্ষিত হয় (সার্ভারে নয়)। পোস্ট করা এন্ট্রি মোছা যায় না, ভুল হলে রিভার্স করতে হয়। নমুনা ৩টি এন্ট্রি দেখানোর জন্য দেওয়া, &quot;Clear all entries&quot; দিয়ে মুছে নিজের হিসাব শুরু করুন। Purchase, Payroll ও E-Commerce এখনো হিসাবের সঙ্গে যুক্ত নয়।
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Cash & bank" value={m(kpi.cash)} />
        <Stat label="Receivable" value={m(kpi.ar)} sub="customers owe you" />
        <Stat label="Payable" value={m(kpi.ap)} sub="you owe suppliers" />
        <Stat label="Net this month" value={m(kpi.net)} sub={kpi.net < 0 ? "loss" : "profit"} />
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className={btnGhost} onClick={syncSales}>Post Sales invoices and payments to books</button>
        <button type="button" className={btnGhost} onClick={clearAll}>Clear all entries</button>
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
              href={i.href ?? `/business/accounting/${i.slug}`}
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
