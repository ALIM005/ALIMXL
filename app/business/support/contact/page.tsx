"use client";

import { useState } from "react";
import { Field, PageHead, btnGhost, btnPrimary, inputCls } from "../../production/ui";
import { SUPPORT_EMAIL } from "../activity";

const PRIORITIES = ["Low", "Medium", "High", "Critical"] as const;

export default function ContactPage() {
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [priority, setPriority] = useState<(typeof PRIORITIES)[number]>("Medium");
  const [withInfo, setWithInfo] = useState(true);
  const [copied, setCopied] = useState(false);

  const body = () => {
    let t = message.trim();
    if (withInfo) {
      t += `\n\n---\nPriority: ${priority}\nPage: ${window.location.href}\nBrowser: ${navigator.userAgent}\nTime: ${new Date().toISOString()}`;
    } else {
      t += `\n\n---\nPriority: ${priority}`;
    }
    return t;
  };

  const openMail = () => {
    const s = `[ALIMXL Support] ${subject.trim()}`;
    window.location.href = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(s)}&body=${encodeURIComponent(body())}`;
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(SUPPORT_EMAIL);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  const ready = subject.trim() !== "" && message.trim() !== "";

  return (
    <main className="mx-auto max-w-3xl px-4 py-5">
      <PageHead title="Contact Support" desc="সমস্যার বিবরণ লিখে ইমেইল খুলুন। বার্তা আপনার নিজের ইমেইল অ্যাপ থেকে যাবে।" />

      <div className="rounded-2xl border border-[#CFE5D5] bg-white p-5">
        <Field label="বিষয়">
          <input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="যেমন: Work Orders পেজে সংখ্যা মিলছে না" />
        </Field>
        <Field label="গুরুত্ব">
          <select className={inputCls} value={priority} onChange={(e) => setPriority(e.target.value as (typeof PRIORITIES)[number])}>
            {PRIORITIES.map((p) => (
              <option key={p}>{p}</option>
            ))}
          </select>
        </Field>
        <Field label="সমস্যার বিবরণ">
          <textarea className={`${inputCls} min-h-[140px]`} value={message} onChange={(e) => setMessage(e.target.value)} placeholder="কী করছিলেন, কী হলো, আর কী হওয়ার কথা ছিল" />
        </Field>

        <label className="mb-4 flex items-start gap-2 text-sm text-[#35523F]">
          <input type="checkbox" className="mt-1" checked={withInfo} onChange={(e) => setWithInfo(e.target.checked)} />
          <span>ইমেইলে পেজের ঠিকানা, ব্রাউজারের তথ্য ও সময় যোগ করুন, যাতে সমস্যা খুঁজে পাওয়া সহজ হয়। ইমেইল পাঠানোর আগে আপনি সবকিছু দেখে বদলাতে পারবেন।</span>
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <button className={btnPrimary} onClick={openMail} disabled={!ready}>ইমেইল খুলুন</button>
          <button className={btnGhost} onClick={copy}>{copied ? "কপি হয়েছে" : "ইমেইল ঠিকানা কপি"}</button>
        </div>
      </div>

      <div className="mt-4 rounded-2xl border border-[#CFE5D5] bg-white p-5 text-sm text-[#35523F]">
        <p>
          সরাসরি ইমেইল: <a className="font-bold text-[#00682A] underline" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
        </p>
        <p className="mt-2">১ দিনের মধ্যে সমাধানের লক্ষ্য রয়েছে।</p>
        <p className="mt-2 text-xs text-[#6B8575]">ALIMXL, Smart Family IT Solutions World-এর পণ্য।</p>
      </div>
    </main>
  );
}
