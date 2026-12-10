"use client";

import { useMemo, useState } from "react";
import { Empty, PageHead, inputCls } from "../../production/ui";

interface Faq {
  q: string;
  a: string;
  tag: string;
}

const FAQS: Faq[] = [
  {
    q: "আমার তথ্য কোথায় সংরক্ষিত থাকে?",
    a: "Production মডিউলের Work Orders, BOM, Raw Materials ও OEE-র তথ্য এই ব্রাউজারেই সংরক্ষিত হয়, সার্ভারে নয়। ব্রাউজারের সাইট-ডেটা মুছলে বা অন্য কম্পিউটারে খুললে সেগুলো দেখা যাবে না। HR-এর Employees ছাড়া বাকি পেজ এবং Inventory-র পেজগুলো এখনো নমুনা তথ্যে চলে, রিফ্রেশ দিলে পরিবর্তন মুছে যায়।",
    tag: "তথ্য",
  },
  {
    q: "ALIMXL কতদিন বিনামূল্যে ব্যবহার করা যায়?",
    a: "লগইন করলে এক বছর বিনামূল্যে ব্যবহার করা যায়।",
    tag: "অ্যাকাউন্ট",
  },
  {
    q: "কোন ডিভাইসে ALIMXL চলে?",
    a: "ল্যাপটপ ও মোবাইল, দুই ধরনের ব্রাউজারেই চলে।",
    tag: "সাধারণ",
  },
  {
    q: "একটি শিটে সর্বোচ্চ কত সারি ও কলাম রাখা যায়?",
    a: "প্রতিটি শিটে ২০,০০,০০০ সারি ও ১,০০,০০০ কলাম পর্যন্ত সমর্থিত।",
    tag: "স্প্রেডশিট",
  },
  {
    q: "বড় ডেটা প্রিন্ট করতে এত সময় লাগছে কেন?",
    a: "১ লাখ সারির HTML প্রিন্টে প্রায় ১৩ মিনিট লাগে। এটা জানা সীমাবদ্ধতা, বড় প্রিন্ট আরও দ্রুত করার কাজ চলছে। ১ লাখ সারির ৫,৮৮৩ পৃষ্ঠার প্রিন্ট প্রিভিউ Edge-এ আটকে না গিয়ে সম্পূর্ণ হয়েছে।",
    tag: "স্প্রেডশিট",
  },
  {
    q: "ডাউনলোড বা প্রিন্ট শুরু হচ্ছে না, কী করব?",
    a: "ব্রাউজারের পপ-আপ ও ডাউনলোড ব্লক আছে কি না দেখুন এবং www.alimxl.app-এর জন্য অনুমতি দিন। তাতেও না হলে Contact Support থেকে সমস্যাটা জানান।",
    tag: "সমস্যা",
  },
  {
    q: "QR / Barcode স্ক্যানারে ক্যামেরা চালু হচ্ছে না।",
    a: "ব্রাউজার ক্যামেরা ব্যবহারের অনুমতি চাইলে Allow দিন। আগে Never allow দিয়ে থাকলে ঠিকানার বারের ক্যামেরা আইকন থেকে অনুমতি আবার চালু করুন।",
    tag: "সমস্যা",
  },
  {
    q: "গুরুত্বপূর্ণ আর্থিক বা ব্যবসায়িক কাজের আগে কী করা উচিত?",
    a: "হিসাবের ফলাফল যাচাই করুন এবং নিয়মিত আলাদা backup রাখুন।",
    tag: "নিরাপত্তা",
  },
  {
    q: "সমস্যা হলে কীভাবে জানাব?",
    a: "Contact Support পেজ থেকে ইমেইল পাঠান। ১ দিনের মধ্যে সমাধানের লক্ষ্য রয়েছে।",
    tag: "সাধারণ",
  },
];

export default function HelpCenterPage() {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<number | null>(0);

  const shown = useMemo(() => {
    const t = q.trim().toLowerCase();
    return t ? FAQS.filter((f) => `${f.q} ${f.a} ${f.tag}`.toLowerCase().includes(t)) : FAQS;
  }, [q]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-5">
      <PageHead title="Help Center" desc="ALIMXL ব্যবহারের সাধারণ প্রশ্ন ও সমাধান।" />
      <input className={`${inputCls} mb-4`} placeholder="প্রশ্ন খুঁজুন..." value={q} onChange={(e) => setQ(e.target.value)} />

      <div className="space-y-2">
        {shown.map((f, i) => {
          const isOpen = open === i;
          return (
            <div key={f.q} className="rounded-2xl border border-[#CFE5D5] bg-white">
              <button
                type="button"
                onClick={() => setOpen(isOpen ? null : i)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left"
              >
                <span className="font-semibold text-[#0B2E17]">{f.q}</span>
                <span className="flex shrink-0 items-center gap-2">
                  <span className="rounded-full bg-[#E3F4E8] px-2.5 py-0.5 text-xs font-semibold text-[#00682A]">{f.tag}</span>
                  <span className="text-lg text-[#00842B]">{isOpen ? "−" : "+"}</span>
                </span>
              </button>
              {isOpen && <p className="border-t border-[#E3F4E8] px-4 py-3 text-sm leading-7 text-[#35523F]">{f.a}</p>}
            </div>
          );
        })}
        {shown.length === 0 && <Empty text="কিছু পাওয়া যায়নি। Contact Support থেকে প্রশ্নটা পাঠান।" />}
      </div>
    </main>
  );
}
