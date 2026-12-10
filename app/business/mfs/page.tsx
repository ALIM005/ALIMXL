"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Stat, useStore } from "../production/ui";
import { CFG_KEY, CLOSE_KEY, TX_KEY, WAL_KEY, lastClose, position, round2, seedConfig, seedTxs, seedWallets, todayStr } from "./data";
import type { CloseRec, MfsCfg, Tx, Wallet } from "./data";

const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });

const CATS = ["লেনদেন", "হিসাব", "নিয়ম"] as const;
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
  { slug: "transactions", icon: "💸", title: "Transactions", desc: "ক্যাশ ইন, ক্যাশ আউট, সেন্ড মানি, রিচার্জ ও ফ্লোট", cat: "লেনদেন" },
  { slug: "wallets", icon: "👛", title: "Wallets and Float", desc: "bKash, Nagad, Rocket ওয়ালেটের ই-ফ্লোট ও নগদ", cat: "লেনদেন" },
  { slug: "reconcile", icon: "🧾", title: "Day Close", desc: "নগদ ও ওয়ালেট মিলিয়ে দিন বন্ধ, হিসাবে পোস্ট", cat: "হিসাব" },
  { slug: "commission", icon: "📈", title: "Commission", desc: "প্রোভাইডার ও সেবা অনুযায়ী মাসের আয়", cat: "হিসাব" },
  { slug: "settings", icon: "⚙️", title: "Settings", desc: "কমিশনের হার, বড় লেনদেন ও কম ফ্লোটের সীমা", cat: "নিয়ম" },
];

export default function MfsHubPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"সব" | Cat>("সব");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [txs] = useStore<Tx[]>(TX_KEY, seedTxs);
  const [wallets] = useStore<Wallet[]>(WAL_KEY, seedWallets);
  const [closes] = useStore<CloseRec[]>(CLOSE_KEY, () => []);
  const [cfg] = useStore<MfsCfg>(CFG_KEY, seedConfig);

  const kpi = useMemo(() => {
    const t = todayStr();
    const pos = position(txs, wallets, closes, cfg);
    const mine = txs.filter((x) => !x.voided && x.date === t && x.type !== "Float Top-up" && x.type !== "Float to Bank");
    const month = txs.filter((x) => !x.voided && x.date.startsWith(t.slice(0, 7)));
    return {
      cash: pos.cash,
      float: round2(Object.values(pos.floats).reduce((s, v) => s + v, 0)),
      count: mine.length,
      volume: round2(mine.reduce((s, x) => s + x.amount, 0)),
      earned: round2(month.reduce((s, x) => s + x.commission + x.fee, 0)),
      last: lastClose(closes)?.date ?? "",
      t,
    };
  }, [txs, wallets, closes, cfg]);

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
        এজেন্ট লেনদেন, ওয়ালেট ফ্লোট, দিনের শেষে নগদ মেলানো ও কমিশনের হিসাব এক জায়গায়। একটি পেজ বেছে নিন।
      </p>

      <div
        className="mt-4 rounded-xl border px-4 py-3 text-sm"
        style={{ background: "#FFF6D6", borderColor: "#F0D36B", ...tone("#6B4B00") }}
      >
        এখানে bKash, Nagad বা Rocket-এর সঙ্গে কোনো সংযোগ নেই, সব লেনদেন আপনি নিজে লেখেন। দিন বন্ধ করলে সেই দিনের লেনদেন লক হয়। কমিশনের হার ও ওয়ালেটের টাকার অঙ্ক নমুনা, নিজের তথ্য দিন। তথ্য এই ব্রাউজারেই থাকে (সার্ভারে নয়)।
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Cash in hand" value={kpi.cash.toLocaleString("en-US")} />
        <Stat label="Total e-float" value={kpi.float.toLocaleString("en-US")} />
        <Stat label="Today" value={`${kpi.count} transactions`} sub={`volume ${kpi.volume.toLocaleString("en-US")}`} />
        <Stat label="Earned this month" value={kpi.earned.toLocaleString("en-US")} sub={kpi.last ? `last day close ${kpi.last}` : "no day closed yet"} />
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
              href={i.href ?? `/business/mfs/${i.slug}`}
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
