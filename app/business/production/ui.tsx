"use client";

import { useEffect, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";

export function useStore<T>(key: string, seed: () => T): [T, Dispatch<SetStateAction<T>>] {
  const [val, setVal] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return JSON.parse(raw) as T;
    } catch {
      /* use seed */
    }
    return seed();
  });
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      /* storage unavailable */
    }
  }, [key, val]);
  return [val, setVal];
}

export const inputCls =
  "w-full rounded-xl border border-[#BFDDC8] bg-white px-3 py-2 text-sm text-[#0B2E17] outline-none focus:border-[#00842B]";
export const btnPrimary =
  "rounded-xl bg-[#00842B] px-4 py-2 text-sm font-bold text-white hover:bg-[#006228] disabled:opacity-40";
export const btnGhost =
  "rounded-lg border border-[#BFDDC8] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B2E17] hover:border-[#00842B]";

export const inDays = (n: number) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
export const today = () => inDays(0);

export function nextId(prefix: string, existing: string[]) {
  let max = 1000;
  for (const id of existing) {
    const n = parseInt(id.split("-")[1] ?? "0", 10);
    if (!Number.isNaN(n) && n > max) max = n;
  }
  return `${prefix}-${max + 1}`;
}

export const pct = (v: number) => `${(v * 100).toFixed(1)}%`;
export const num = (v: number) => v.toLocaleString("en-US", { maximumFractionDigits: 2 });

export function PageHead({ title, desc, right }: { title: string; desc: string; right?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-[#CFE5D5] pb-4">
      <div>
        <h1 className="text-2xl font-black text-[#0B2E17] md:text-3xl">{title}</h1>
        <p className="mt-1 text-sm text-[#4B6355]">{desc}</p>
      </div>
      {right}
    </div>
  );
}

export function Stat({ label, value, sub }: { label: string; value: ReactNode; sub?: string }) {
  return (
    <div className="rounded-2xl border border-[#CFE5D5] bg-white p-4">
      <p className="text-xs font-semibold uppercase tracking-wider text-[#4B6355]">{label}</p>
      <p className="mt-1 text-2xl font-black text-[#0B2E17]">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-[#6B8575]">{sub}</p>}
    </div>
  );
}

export function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`rounded-full border px-4 py-1.5 text-sm font-semibold transition ${
        active ? "border-[#00842B] bg-[#00842B] text-white" : "border-[#BFDDC8] bg-white text-[#0B2E17] hover:border-[#00842B]"
      }`}
    >
      {children}
    </button>
  );
}

const BADGE = {
  ok: "bg-emerald-500/10 text-emerald-700 border-emerald-500/25",
  warn: "bg-amber-500/10 text-amber-700 border-amber-500/25",
  bad: "bg-red-500/10 text-red-700 border-red-500/25",
  info: "bg-sky-500/10 text-sky-700 border-sky-500/25",
  mute: "bg-slate-500/10 text-slate-600 border-slate-500/20",
} as const;
export type Kind = keyof typeof BADGE;

export function Badge({ kind, children }: { kind: Kind; children: ReactNode }) {
  return <span className={`inline-block whitespace-nowrap rounded-full border px-2.5 py-0.5 text-xs font-bold ${BADGE[kind]}`}>{children}</span>;
}

const BAR = { ok: "bg-[#00842B]", warn: "bg-amber-500", bad: "bg-red-500", info: "bg-sky-500", mute: "bg-slate-400" } as const;

export function Bar({ value, kind = "ok" }: { value: number; kind?: Kind }) {
  const w = Math.max(0, Math.min(100, value));
  return (
    <div className="h-2 w-full overflow-hidden rounded-full bg-[#E3F4E8]">
      <div className={`h-full rounded-full ${BAR[kind]}`} style={{ width: `${w}%` }} />
    </div>
  );
}

export function Modal({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 p-4" onClick={onClose}>
      <div
        className={`max-h-[90vh] w-full overflow-y-auto rounded-2xl border border-[#CFE5D5] bg-white p-5 shadow-xl ${wide ? "max-w-3xl" : "max-w-md"}`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-black text-[#0B2E17]">{title}</h2>
          <button type="button" onClick={onClose} className="rounded-full px-2 text-xl leading-none text-[#4B6355] hover:text-[#0B2E17]" aria-label="Close">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="mb-3 block">
      <span className="mb-1 block text-xs font-semibold text-[#35523F]">{label}</span>
      {children}
    </label>
  );
}

export function Empty({ text }: { text: string }) {
  return <div className="p-10 text-center text-sm text-[#4B6355]">{text}</div>;
}

export const tableWrap = "overflow-x-auto rounded-2xl border border-[#CFE5D5] bg-white";
export const th = "px-4 py-3 text-left text-xs font-bold uppercase tracking-wider text-[#4B6355]";
export const td = "px-4 py-3 text-sm text-[#0B2E17]";
