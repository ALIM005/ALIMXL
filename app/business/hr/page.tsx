import Link from "next/link";

const INK = { color: "#1F1E1D", WebkitTextFillColor: "#1F1E1D" } as const;
const MUTED = { color: "#605E5C", WebkitTextFillColor: "#605E5C" } as const;
const GREEN = { color: "#006B2D", WebkitTextFillColor: "#006B2D" } as const;
const NOTE = { color: "#7A4B00", WebkitTextFillColor: "#7A4B00" } as const;

interface Item {
  slug: string;
  icon: string;
  title: string;
  desc: string;
}

const GROUPS: { title: string; items: Item[] }[] = [
  {
    title: "মানুষ",
    items: [
      { slug: "employees", icon: "👥", title: "Employees", desc: "কর্মীর মাস্টার তথ্য, সেকশন ও ফিল্ড" },
      { slug: "employee-profile", icon: "🪪", title: "Employee Profile", desc: "একজন কর্মীর পূর্ণ প্রোফাইল" },
      { slug: "id-card-generator", icon: "🆔", title: "ID Card Generator", desc: "কর্মীর আইডি কার্ড তৈরি ও প্রিভিউ" },
    ],
  },
  {
    title: "চাকরির ধাপ",
    items: [
      { slug: "contracts", icon: "📄", title: "Contracts", desc: "চুক্তির রেজিস্টার ও নবায়ন" },
      { slug: "performance", icon: "📈", title: "Performance", desc: "KPI স্কোর ও মূল্যায়ন" },
      { slug: "promotions", icon: "🏅", title: "Promotions", desc: "পদোন্নতির তালিকা ও অনুমোদন" },
      { slug: "disciplinary-actions", icon: "⚖️", title: "Disciplinary Actions", desc: "শৃঙ্খলা-মামলার রেজিস্টার" },
    ],
  },
  {
    title: "ছুটি ও হাজিরা",
    items: [
      { slug: "leave-management", icon: "🌴", title: "Leave Management", desc: "ছুটির আবেদন, অনুমোদন ও বাতিল" },
      { slug: "attendance", icon: "🕒", title: "Attendance", desc: "বায়োমেট্রিক হাজিরার ফিড" },
    ],
  },
  {
    title: "টুল",
    items: [{ slug: "scanner", icon: "📠", title: "Universal Scanner", desc: "স্ক্যান বা আপলোড করা ফাইল সংশ্লিষ্ট মডিউলে পাঠানো" }],
  },
];

export default function HrHubPage() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-6" style={INK}>
      <h1 className="text-2xl font-bold" style={INK}>
        HR ম্যানেজমেন্ট
      </h1>
      <p className="mt-1 text-sm" style={MUTED}>
        কর্মী, ছুটি, চুক্তি ও পদোন্নতির সব কাজ এক জায়গায়।
      </p>

      <div className="mt-4 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm" style={NOTE}>
        এই পেজগুলো এখন নমুনা তথ্য দিয়ে চলছে। Employees বাদে বাকিগুলোর পরিবর্তন রিফ্রেশ দিলে মুছে যায়। আসল তথ্য সংরক্ষণ আলাদা কাজ।
      </div>

      {GROUPS.map((g) => (
        <section key={g.title} className="mt-6">
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide" style={MUTED}>
            {g.title}
          </h2>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {g.items.map((i) => (
              <Link
                key={i.slug}
                href={`/business/hr/${i.slug}`}
                className="block rounded-xl border border-[#D9E6DC] bg-white p-4 transition hover:border-[#006B2D] hover:shadow-md"
              >
                <div className="text-3xl">{i.icon}</div>
                <div className="mt-2 text-base font-semibold" style={INK}>
                  {i.title}
                </div>
                <div className="mt-1 text-sm" style={MUTED}>
                  {i.desc}
                </div>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
