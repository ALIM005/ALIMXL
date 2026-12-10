"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import VoiceButton from "./VoiceButton";
import { getStoredLicenseCode } from "../lib/license";

interface ChatMsg {
  role: "user" | "assistant";
  content: string;
}

const AI_PAGE = "/business/ai-tools";
const KEY_CHATS = "alimxl_ai_chats_v2";
const MAX_PAIRS = 5;
const MAX_CHATS = 50;

const uid = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : `v${Date.now()}${Math.random().toString(16).slice(2)}`);

function saveVoiceChat(history: ChatMsg[]) {
  if (history.length === 0) return;
  try {
    const raw = localStorage.getItem(KEY_CHATS);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (!Array.isArray(parsed)) return;
    const first = history.find((m) => m.role === "user")?.content ?? "Voice chat";
    const chat = {
      id: uid(),
      title: first.slice(0, 40),
      updated: Date.now(),
      messages: history.map((m) => ({ id: uid(), role: m.role, content: m.content, ...(m.role === "user" ? { voice: true } : {}) })),
    };
    localStorage.setItem(KEY_CHATS, JSON.stringify([chat, ...parsed].slice(0, MAX_CHATS)));
  } catch {
    /* storage unavailable: the page still opens */
  }
}

export default function AiVoiceOrb() {
  const router = useRouter();
  const history = useRef<ChatMsg[]>([]);
  const pendingError = useRef("");
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [caption, setCaption] = useState<{ you: string; ai: string } | null>(null);
  const [note, setNote] = useState("");

  const show = useCallback((fn: () => void, ms: number) => {
    fn();
    if (hideTimer.current) clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => {
      setCaption(null);
      setNote("");
    }, ms);
  }, []);

  useEffect(() => () => {
    if (hideTimer.current) clearTimeout(hideTimer.current);
  }, []);

  const ask = useCallback(
    async (text: string): Promise<string | null> => {
      const payload = [...history.current.slice(-MAX_PAIRS * 2), { role: "user" as const, content: text.slice(0, 2800) }];
      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-alimxl-license": getStoredLicenseCode() },
          body: JSON.stringify({ messages: payload, mode: "software" }),
        });
        const data: unknown = await res.json().catch(() => null);
        const rec = typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
        if (!res.ok || typeof rec.reply !== "string" || !rec.reply) {
          const msg = typeof rec.error === "string" ? rec.error : "AI উত্তর দিতে পারেনি। আবার চেষ্টা করুন।";
          pendingError.current = msg;
          if (res.status === 401 || res.status === 402 || res.status === 403) setTimeout(() => router.push(AI_PAGE), 2200);
          return null;
        }
        const reply = rec.reply;
        history.current = [...history.current, { role: "user" as const, content: text.slice(0, 2800) }, { role: "assistant" as const, content: reply.slice(0, 3800) }].slice(-MAX_PAIRS * 2);
        show(() => setCaption({ you: text, ai: reply }), 12000);
        return reply;
      } catch {
        pendingError.current = "নেটওয়ার্ক সমস্যা। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।";
        return null;
      }
    },
    [router, show],
  );

  const onNotice = useCallback(
    (message: string) => {
      const msg = pendingError.current || message;
      pendingError.current = "";
      show(() => setNote(msg), 6000);
    },
    [show],
  );

  const openAiPage = useCallback(() => {
    saveVoiceChat(history.current);
    history.current = [];
    setCaption(null);
    router.push(AI_PAGE);
  }, [router]);

  const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n)}...` : s);

  return (
    <span className="relative mr-2 inline-flex items-center">
      <VoiceButton variant="orb" lang="bn-BD" onTranscript={() => undefined} onAsk={ask} onNotice={onNotice} onSecond={openAiPage} />
      {(caption || note) && (
        <span role="status" className="absolute left-0 top-full z-50 mt-2 w-72 rounded-xl bg-[#0B2E17] p-3 text-xs shadow-lg" style={{ color: "#FFFFFF", WebkitTextFillColor: "#FFFFFF" }}>
          {note ? (
            <span className="block font-semibold">{note}</span>
          ) : (
            caption && (
              <>
                <span className="mb-1 block opacity-70">আপনি: {clip(caption.you, 90)}</span>
                <span className="block font-semibold">AI: {clip(caption.ai, 180)}</span>
              </>
            )
          )}
        </span>
      )}
    </span>
  );
}
