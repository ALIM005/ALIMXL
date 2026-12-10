"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Stat, useStore } from "../production/ui";
import { MSG_KEY, PREF_KEY, seedMessages, seedPrefs } from "./data";
import type { CommMsg, Pref } from "./data";

const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });

const CATS = ["পাঠানো", "তালিকা", "নিয়ম"] as const;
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
  { slug: "compose", icon: "✉️", title: "Compose", desc: "SMS, WhatsApp বা ইমেইল লিখে নিজের অ্যাপে খোলা", cat: "পাঠানো" },
  { slug: "campaigns", icon: "📣", title: "Campaigns", desc: "টেমপ্লেট থেকে পুরো তালিকার জন্য আলাদা বার্তা", cat: "পাঠানো" },
  { slug: "log", icon: "🗒️", title: "Message Log", desc: "পাঠানো বার্তা, ফলাফল ও কথোপকথন", cat: "তালিকা" },
  { slug: "contacts", icon: "📇", title: "Contacts", desc: "গ্রাহক, সরবরাহকারী ও অন্যদের নম্বর এবং সম্মতি", cat: "তালিকা" },
  { slug: "templates", icon: "🧩", title: "Templates", desc: "{name}, {amount} বসানো পুনর্ব্যবহারযোগ্য বার্তা", cat: "নিয়ম" },
  { slug: "settings", icon: "⚙️", title: "Settings", desc: "দেশের কোড, নীরব সময় ও SMS-এর খরচ", cat: "নিয়ম" },
];

export default function CommunicationHubPage() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<"সব" | Cat>("সব");
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [msgs] = useStore<CommMsg[]>(MSG_KEY, seedMessages);
  const [prefs] = useStore<Pref[]>(PREF_KEY, seedPrefs);

  const kpi = useMemo(() => {
    const month = new Date().toISOString().slice(0, 7);
    const out = msgs.filter((m) => m.direction === "out" && m.status !== "Draft");
    return {
      sent: out.filter((m) => m.at.startsWith(month)).length,
      pending: out.filter((m) => m.status === "Handed off").length,
      failed: out.filter((m) => m.status === "Failed").length,
      optOut: prefs.filter((p) => p.optOut).length,
    };
  }, [msgs, prefs]);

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
        বার্তা লেখা, টেমপ্লেট থেকে ক্যাম্পেইন, সম্মতি ও পাঠানোর লগ এক জায়গায়। একটি পেজ বেছে নিন।
      </p>

      <div
        className="mt-4 rounded-xl border px-4 py-3 text-sm"
        style={{ background: "#FFF6D6", borderColor: "#F0D36B", ...tone("#6B4B00") }}
      >
        এখানে SMS গেটওয়ে নেই, তাই সিস্টেম নিজে বার্তা পৌঁছে দেয় না। এটি আপনার ফোনের SMS, WhatsApp বা ইমেইল অ্যাপ বার্তাসহ খুলে দেয় এবং প্রতিটি হস্তান্তর লগে রাখে। তথ্য এই ব্রাউজারেই থাকে (সার্ভারে নয়)।
      </div>

      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sent this month" value={kpi.sent} />
        <Stat label="Waiting for outcome" value={kpi.pending} sub="mark delivered or failed" />
        <Stat label="Failed" value={kpi.failed} />
        <Stat label="Do not contact" value={kpi.optOut} />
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
              href={i.href ?? `/business/communication/${i.slug}`}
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
