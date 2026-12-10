"use client";

import Link from "next/link";

const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });

interface Part {
  title: string;
  desc: string;
  state: "next" | "later";
}

const SKILLS: { name: string; icon: string; parts: Part[] }[] = [
  {
    name: "Speaking",
    icon: "🎤",
    parts: [
      { title: "Part 1", desc: "দৈনন্দিন বিষয়ে ছোট প্রশ্ন ও ছোট ফিডব্যাক", state: "next" },
      { title: "Part 2", desc: "এক মিনিটের বক্তব্য", state: "later" },
      { title: "Part 3", desc: "গভীর আলোচনা", state: "later" },
    ],
  },
  { name: "Listening", icon: "🎧", parts: [{ title: "Practice", desc: "শোনা ও উত্তর মেলানো", state: "later" }] },
  { name: "Reading", icon: "📖", parts: [{ title: "Practice", desc: "অনুচ্ছেদ পড়ে প্রশ্নের উত্তর", state: "later" }] },
  { name: "Writing", icon: "✍️", parts: [{ title: "Practice", desc: "লেখা ও সংশোধন", state: "later" }] },
];

export default function IeltsHomePage() {
  return (
    <main className="min-h-screen bg-[#E8F3EC] px-4 py-6">
      <div className="mx-auto max-w-4xl">
        <Link href="/" className="inline-block rounded-full bg-[#0B2E17] px-4 py-2 text-sm font-bold" style={tone("#FFFFFF")}>
          ← হোম
        </Link>

        <header className="mt-5 rounded-3xl border border-[#BFDDC8] bg-white p-6">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#00842B] text-2xl">🎓</span>
            <div>
              <h1 className="text-3xl font-black" style={tone("#0B2E17")}>ALIMXL IELTS</h1>
              <p className="text-sm" style={tone("#35523F")}>প্রথমে স্পিকিং, তারপর ধাপে ধাপে বাকি দক্ষতা। সহজ থেকে অ্যাডভান্স স্তরে।</p>
            </div>
          </div>
        </header>

        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {SKILLS.map((s) => (
            <section key={s.name} className="rounded-2xl border border-[#CFE5D5] bg-white p-4">
              <h2 className="mb-3 flex items-center gap-2 text-lg font-black" style={tone("#0B2E17")}>
                <span>{s.icon}</span>
                {s.name}
              </h2>
              <ul className="space-y-2">
                {s.parts.map((p) => (
                  <li key={p.title} className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2 ${p.state === "next" ? "border-[#00842B] bg-[#F2FAF5]" : "border-[#E3F4E8] bg-white opacity-70"}`}>
                    <div>
                      <p className="text-sm font-bold" style={tone("#0B2E17")}>{p.title}</p>
                      <p className="text-xs" style={tone("#4B6355")}>{p.desc}</p>
                    </div>
                    <span className={`whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-bold ${p.state === "next" ? "bg-[#00842B]" : "bg-slate-200"}`} style={tone(p.state === "next" ? "#FFFFFF" : "#475569")}>
                      {p.state === "next" ? "প্রথম ধাপ, তৈরি হচ্ছে" : "পরে"}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        <p className="mt-5 text-xs" style={tone("#4B6355")}>
          ALIMXL IELTS একটি স্বাধীন অনুশীলনের টুল। এটি IELTS পরীক্ষা পরিচালনাকারী কোনো প্রতিষ্ঠানের সঙ্গে যুক্ত বা তাদের দ্বারা অনুমোদিত নয়। এখানকার ফিডব্যাক পরীক্ষার আসল স্কোর নয়।
        </p>
      </div>
    </main>
  );
}
