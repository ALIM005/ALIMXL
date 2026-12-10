"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { MAT_KEY, OEE_KEY, WO_KEY } from "../../production/data";
import type { Mat } from "../../production/data";
import { Badge, Chip, Empty, PageHead, btnGhost, today } from "../../production/ui";
import type { Kind } from "../../production/ui";

interface Alert {
  id: string;
  kind: Kind;
  level: "Error" | "Warning";
  title: string;
  desc: string;
  href: string;
}

interface Wo {
  id: string;
  product: string;
  due: string;
  status: string;
}

interface Oee {
  id: string;
  date: string;
  machine: string;
  planned: number;
  down: number;
  cycle: number;
  total: number;
  reject: number;
}

function read<T>(key: string): T[] | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T[]) : null;
  } catch {
    return null;
  }
}

function build(): Alert[] {
  const out: Alert[] = [];

  for (const m of read<Mat>(MAT_KEY) ?? []) {
    if (m.stock <= 0) {
      out.push({ id: `m-${m.id}`, kind: "bad", level: "Error", title: `${m.name} - মজুত শেষ`, desc: `${m.id}: মজুত ০ ${m.unit}। রিঅর্ডার পয়েন্ট ${m.reorder} ${m.unit}।`, href: "/business/production/materials" });
    } else if (m.stock <= m.reorder) {
      const cover = m.dailyUse > 0 ? ` প্রায় ${(m.stock / m.dailyUse).toFixed(1)} দিন চলবে।` : "";
      out.push({ id: `m-${m.id}`, kind: "warn", level: "Warning", title: `${m.name} - রিঅর্ডার দরকার`, desc: `মজুত ${m.stock} ${m.unit}, রিঅর্ডার পয়েন্ট ${m.reorder} ${m.unit}।${cover}`, href: "/business/production/materials" });
    }
  }

  for (const o of read<Wo>(WO_KEY) ?? []) {
    if (o.due < today() && o.status !== "Completed" && o.status !== "Cancelled") {
      out.push({ id: `w-${o.id}`, kind: "bad", level: "Error", title: `${o.id} - শেষ তারিখ পেরিয়ে গেছে`, desc: `${o.product}, শেষ তারিখ ${o.due}, অবস্থা ${o.status}।`, href: "/business/production/work-orders" });
    }
  }

  for (const r of read<Oee>(OEE_KEY) ?? []) {
    const run = Math.max(0, r.planned - r.down);
    const a = r.planned > 0 ? run / r.planned : 0;
    const p = run > 0 ? Math.min((r.cycle * r.total) / 60, run) / run : 0;
    const q = r.total > 0 ? (r.total - r.reject) / r.total : 0;
    const oee = a * p * q;
    if (oee < 0.6) {
      out.push({ id: `o-${r.id}`, kind: "warn", level: "Warning", title: `${r.machine} - OEE কম`, desc: `${r.date}: OEE ${(oee * 100).toFixed(1)}% (৬০%-এর নিচে)।`, href: "/business/production/oee" });
    }
  }

  return out;
}

export default function NotificationsPage() {
  const [alerts, setAlerts] = useState<Alert[]>(build);
  const [level, setLevel] = useState<"All" | "Error" | "Warning">("All");
  const shown = useMemo(() => alerts.filter((a) => level === "All" || a.level === level), [alerts, level]);

  return (
    <main className="mx-auto max-w-4xl px-4 py-5">
      <PageHead
        title="Notifications"
        desc="এই ব্রাউজারে সংরক্ষিত Production তথ্য থেকে হিসাব করা সতর্কতা: মজুত, মেয়াদোত্তীর্ণ অর্ডার ও কম OEE।"
        right={<button className={btnGhost} onClick={() => setAlerts(build())}>রিফ্রেশ</button>}
      />

      <div className="mb-4 flex flex-wrap gap-2">
        {(["All", "Error", "Warning"] as const).map((l) => (
          <Chip key={l} active={level === l} onClick={() => setLevel(l)}>{l}</Chip>
        ))}
        <span className="ml-auto self-center text-sm text-[#35523F]">{shown.length} টি সতর্কতা</span>
      </div>

      <div className="space-y-2">
        {shown.map((a) => (
          <Link key={a.id} href={a.href} className="flex items-start justify-between gap-3 rounded-2xl border border-[#CFE5D5] bg-white p-4 hover:border-[#00842B]">
            <div>
              <div className="font-bold text-[#0B2E17]">{a.title}</div>
              <div className="mt-0.5 text-sm text-[#4B6355]">{a.desc}</div>
            </div>
            <Badge kind={a.kind}>{a.level}</Badge>
          </Link>
        ))}
        {shown.length === 0 && <Empty text="কোনো সতর্কতা নেই। Production পেজে তথ্য থাকলে এখানে হিসাব হয়ে আসবে।" />}
      </div>
    </main>
  );
}
