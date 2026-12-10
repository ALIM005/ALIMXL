"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { logActivity } from "../support/activity";
import { Stat, btnGhost, today, useStore } from "../production/ui";
import { SET_KEY, money, seedSettings } from "../sales/data";
import type { Settings } from "../sales/data";
import { ENTRY_KEY, seedEntries } from "../accounting/data";
import type { Entry } from "../accounting/data";
import { BILL_KEY, PO_KEY, billBalance, billStatus, seedBills, seedOrders, poStage, syncFromPurchases } from "./data";
import type { Bill, PO } from "./data";

const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });

const CATS = ["অর্ডার", "বিল", "সরবরাহকারী"] as const;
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
  { slug: "orders", icon: "📋", title: "Purchase Orders", desc: "অর্ডার, মাল গ্রহণ ও স্টকে যোগ", cat: "অর্ডার" },
  { slug: "bills", icon: "🧾", title: "Bills", desc: "সরবরাহকারীর বিল, পেমেন্ট ও বকেয়া অবস্থা", cat: "বিল" },
  { slug: "aging", icon: "📅", title: "Payables Aging", desc: "কত দিন ধরে বিল বাকি, ৩০/৬০/৯০ দিনের ভাগে", cat: "বিল" },
  { slug: "suppliers", icon: "🏭", title: "Suppliers", desc: "সরবরাহকারীর তথ্য, পেমেন্টের মেয়াদ ও বকেয়া", cat: "সরবরাহকারী" },
];

export default function PurchaseHubPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"সব" | Cat>("সব");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [bills] = useStore<Bill[]>(BILL_KEY, seedBills);
  const [orders] = useStore<PO[]>(PO_KEY, seedOrders);
  const [entries, setEntries] = useStore<Entry[]>(ENTRY_KEY, seedEntries);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const m = (n: number) => money(settings.currency, n);

  const kpi = useMemo(() => {
    const now = today();
    const open = bills.filter((b) => b.state === "Open");
    return {
      owed: open.reduce((s, b) => s + Math.max(0, billBalance(b)), 0),
      late: open.filter((b) => billStatus(b, now) === "Overdue").reduce((s, b) => s + billBalance(b), 0),
      openPo: orders.filter((o) => ["Sent", "Partial"].includes(poStage(o))).length,
      drafts: bills.filter((b) => b.state === "Draft").length,
    };
  }, [bills, orders]);

  const syncBooks = () => {
    const { created, marks } = syncFromPurchases(entries, bills, today());
    if (created.length === 0) {
      window.alert("Nothing new to post from Purchase.");
      return;
    }
    setEntries((prev) => [...prev.map((e) => (marks[e.id] ? { ...e, reversedBy: marks[e.id] } : e)), ...created]);
    logActivity("Purchase", `Posted ${created.length} entries to accounting`);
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
        অর্ডার থেকে মাল গ্রহণ, বিল ও পেমেন্ট পর্যন্ত ক্রয়ের কাজ এক জায়গায়। একটি পেজ বেছে নিন।
      </p>

      <div
        className="mt-4 rounded-xl border px-4 py-3 text-sm"
        style={{ background: "#FFF6D6", borderColor: "#F0D36B", ...tone("#6B4B00") }}
      >
        তথ্য এই ব্রাউজারেই সংরক্ষিত হয় (সার্ভারে নয়)। মাল গ্রহণ করলে Production-এর কাঁচামাল মজুত ও গড় দাম বাড়ে। হিসাবের খাতায় তোলা আলাদা বোতামে হয়। নমুনা সরবরাহকারী, অর্ডার ও বিল দেখানোর জন্য দেওয়া।
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="You owe" value={m(kpi.owed)} />
        <Stat label="Overdue" value={m(kpi.late)} />
        <Stat label="Open orders" value={kpi.openPo} />
        <Stat label="Draft bills" value={kpi.drafts} />
      </div>
      <div className="mt-3">
        <button type="button" className={btnGhost} onClick={syncBooks}>Post bills and payments to accounting books</button>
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
              href={i.href ?? `/business/purchase/${i.slug}`}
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
