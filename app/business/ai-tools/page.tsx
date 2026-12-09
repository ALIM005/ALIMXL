"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useEffect, useRef, useState } from "react";
import { Check, ChevronDown, Copy, Loader2, Mic, Plus, Send, Square, Trash2, Volume2 } from "lucide-react";
import { getStoredLicenseCode } from "../../../lib/license";
import ProGate from "../../../components/ProGate";

type Lang = "bn" | "en" | "ar";
type Phase = "idle" | "recording" | "thinking" | "speaking";
interface Msg {
  id: string;
  role: "user" | "assistant";
  content: string;
  voice?: boolean;
}

const MAX_INPUT = 2800;
const MAX_HISTORY = 12;
const MAX_SAVED = 100;
const KEY_CHAT = "alimxl_ai_chat_v1";
const KEY_LANG = "alimxl_ai_lang_v1";
const INK = { color: "#201F1E", WebkitTextFillColor: "#201F1E" } as const;
const MUTED = { color: "#605E5C", WebkitTextFillColor: "#605E5C" } as const;
const WHITE = { color: "#FFFFFF", WebkitTextFillColor: "#FFFFFF" } as const;

const L: Record<
  Lang,
  { label: string; speech: string; name: string; ph: string; rec: string; think: string; talk: string; tip: string; sugg: string[] }
> = {
  bn: {
    label: "বাংলা",
    speech: "bn-BD",
    name: "Bengali",
    ph: "একটি বার্তা লিখুন…",
    rec: "শুনছি… কথা শেষ হলে মাইক আবার ক্লিক করুন",
    think: "AI ভাবছে…",
    talk: "AI বলছে… থামাতে মাইক ক্লিক করুন",
    tip: "মাইক ক্লিক করে বলুন, আবার ক্লিক করলে AI উত্তর বলবে",
    sugg: ["ALIMXL-এ কী কী মডিউল আছে?", "Salary Sheet কীভাবে ব্যবহার করব?", "Zakat হিসাব কীভাবে করব?"],
  },
  en: {
    label: "English",
    speech: "en-US",
    name: "English",
    ph: "Write a message…",
    rec: "Listening… click the mic again when you finish",
    think: "AI is thinking…",
    talk: "AI is speaking… click the mic to stop",
    tip: "Click the mic and speak; click again and the AI answers aloud",
    sugg: ["What modules does ALIMXL have?", "How do I use the Salary Sheet?", "How do I calculate Zakat?"],
  },
  ar: {
    label: "العربية",
    speech: "ar-SA",
    name: "Arabic",
    ph: "اكتب رسالة…",
    rec: "أستمع… اضغط على الميكروفون مرة أخرى عند الانتهاء",
    think: "الذكاء الاصطناعي يفكر…",
    talk: "الذكاء الاصطناعي يتحدث… اضغط للإيقاف",
    tip: "اضغط على الميكروفون وتحدث، ثم اضغط مرة أخرى ليجيب بصوته",
    sugg: ["ما هي وحدات ALIMXL؟", "كيف أستخدم كشف الرواتب؟", "كيف أحسب الزكاة؟"],
  },
};

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

function stripForSpeech(t: string): string {
  return t
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_`#>|~]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function chunks(text: string): string[] {
  const parts = text.replace(/([.!?।؟\n])\s+/g, "$1\u0001").split("\u0001");
  const out: string[] = [];
  let cur = "";
  for (const p of parts) {
    if (cur && (cur + " " + p).length > 180) {
      out.push(cur);
      cur = p;
    } else cur = cur ? cur + " " + p : p;
  }
  if (cur) out.push(cur);
  return out.filter(Boolean);
}

export default function AiToolsPage() {
  const [lang, setLang] = useState<Lang>("bn");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [input, setInput] = useState("");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  const recRef = useRef<any>(null);
  const finalRef = useRef("");
  const liveRef = useRef("");
  const baseRef = useRef("");
  const stoppingRef = useRef(false);
  const failedRef = useRef(false);
  const busyRef = useRef(false);
  const tokenRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const msgsRef = useRef<Msg[]>([]);
  const langRef = useRef<Lang>("bn");
  const sendRef = useRef<(t: string, v: boolean) => void>(() => {});

  useEffect(() => {
    msgsRef.current = messages;
    langRef.current = lang;
  });

  useEffect(() => {
    try {
      const c = localStorage.getItem(KEY_CHAT);
      if (c) {
        const p: unknown = JSON.parse(c);
        if (Array.isArray(p)) {
          setMessages(
            p
              .filter((m) => m && typeof m.content === "string" && (m.role === "user" || m.role === "assistant"))
              .slice(-MAX_SAVED),
          );
        }
      }
      const l = localStorage.getItem(KEY_LANG);
      if (l === "bn" || l === "en" || l === "ar") setLang(l);
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY_CHAT, JSON.stringify(messages.slice(-MAX_SAVED)));
      localStorage.setItem(KEY_LANG, lang);
    } catch {}
  }, [messages, lang, ready]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, phase]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      stoppingRef.current = true;
      failedRef.current = true;
      try {
        recRef.current?.abort();
      } catch {}
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, []);

  const speak = useCallback((text: string, l: Lang) => {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    if (!synth) {
      setError("এই ব্রাউজারে ভয়েস আউটপুট নেই।");
      setPhase("idle");
      return;
    }
    synth.cancel();
    const token = ++tokenRef.current;
    const parts = chunks(stripForSpeech(text).slice(0, 3000));
    if (!parts.length) {
      setPhase("idle");
      return;
    }
    const voices = synth.getVoices();
    const code = L[l].speech.toLowerCase();
    const voice =
      voices.find((v) => v.lang.toLowerCase().replace("_", "-") === code) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(code.slice(0, 2)));
    if (!voice && voices.length > 0 && l !== "en") {
      setError(`এই ডিভাইসে ${L[l].label} ভয়েস ইনস্টল নেই; ডিভাইসের ভয়েস/ভাষা সেটিংস দেখুন।`);
    }
    setPhase("speaking");
    parts.forEach((p, i) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = L[l].speech;
      if (voice) u.voice = voice;
      const done = () => {
        if (tokenRef.current === token && i === parts.length - 1) setPhase("idle");
      };
      u.onend = done;
      u.onerror = done;
      synth.speak(u);
    });
  }, []);

  const send = useCallback(
    async (text: string, viaVoice: boolean) => {
      const raw = text.trim();
      if (!raw) {
        setPhase("idle");
        return;
      }
      if (busyRef.current) return;
      busyRef.current = true;
      const l = langRef.current;
      const content = raw.slice(0, MAX_INPUT);
      const user: Msg = { id: uid(), role: "user", content, voice: viaVoice };
      const next = [...msgsRef.current, user];
      setMessages(next);
      setInput("");
      setError(raw.length > MAX_INPUT ? `লেখা ${MAX_INPUT} অক্ষরে কাটা হয়েছে।` : null);
      setPhase("thinking");

      const controller = new AbortController();
      abortRef.current = controller;
      const payload = next.slice(-MAX_HISTORY).map((m, i, arr) => ({
        role: m.role,
        content: i === arr.length - 1 ? `${m.content}\n\n[Reply in ${L[l].name}]` : m.content.slice(0, 3900),
      }));

      const fail = (message: string) => {
        setError(message);
        setMessages((prev) => prev.filter((m) => m.id !== user.id));
        setInput(content);
        setPhase("idle");
      };

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-alimxl-license": getStoredLicenseCode() },
          body: JSON.stringify({ messages: payload, mode: "software" }),
          signal: controller.signal,
        });
        const data: unknown = await res.json().catch(() => null);
        const rec = typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
        if (!res.ok || typeof rec.reply !== "string" || !rec.reply) {
          fail(typeof rec.error === "string" ? rec.error : "AI উত্তর দিতে পারেনি। আবার চেষ্টা করুন।");
          return;
        }
        const reply = rec.reply;
        setMessages((prev) => [...prev, { id: uid(), role: "assistant", content: reply }]);
        if (viaVoice) speak(reply, l);
        else setPhase("idle");
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") {
          setPhase("idle");
          return;
        }
        fail("নেটওয়ার্ক সমস্যা। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।");
      } finally {
        busyRef.current = false;
      }
    },
    [speak],
  );

  useEffect(() => {
    sendRef.current = (t, v) => void send(t, v);
  }, [send]);

  const startRec = () => {
    const w = window as any;
    const Ctor = w.SpeechRecognition || w.webkitSpeechRecognition;
    if (!Ctor) {
      setError("এই ব্রাউজারে ভয়েস ইনপুট নেই। Chrome বা Edge ব্যবহার করুন।");
      return;
    }
    tokenRef.current++;
    window.speechSynthesis?.cancel();
    setError(null);
    finalRef.current = "";
    liveRef.current = "";
    baseRef.current = input.trim();
    stoppingRef.current = false;
    failedRef.current = false;

    const r = new Ctor();
    r.lang = L[lang].speech;
    r.continuous = true;
    r.interimResults = true;

    r.onresult = (e: any) => {
      let interim = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const res = e.results[i];
        const t: string = res[0].transcript;
        if (res.isFinal) finalRef.current += t + " ";
        else interim += t;
      }
      liveRef.current = (finalRef.current + interim).trim();
      setInput((baseRef.current ? baseRef.current + " " : "") + liveRef.current);
    };

    r.onerror = (e: any) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      failedRef.current = true;
      setError(
        e.error === "not-allowed" || e.error === "service-not-allowed"
          ? "মাইক্রোফোনের অনুমতি দেওয়া হয়নি। ব্রাউজারের সাইট সেটিংসে অনুমতি দিন।"
          : "ভয়েস ইনপুটে সমস্যা হয়েছে। আবার চেষ্টা করুন।",
      );
    };

    r.onend = () => {
      if (!stoppingRef.current && !failedRef.current) {
        try {
          r.start();
          return;
        } catch {}
      }
      recRef.current = null;
      if (stoppingRef.current && !failedRef.current) {
        const full = ((baseRef.current ? baseRef.current + " " : "") + liveRef.current).trim();
        sendRef.current(full, true);
      } else {
        setPhase("idle");
      }
    };

    recRef.current = r;
    try {
      r.start();
      setPhase("recording");
    } catch {
      recRef.current = null;
      setError("মাইক চালু করা যায়নি। আবার চেষ্টা করুন।");
    }
  };

  const stopRec = () => {
    stoppingRef.current = true;
    setPhase("thinking");
    try {
      recRef.current?.stop();
    } catch {
      sendRef.current(((baseRef.current ? baseRef.current + " " : "") + liveRef.current).trim(), true);
    }
  };

  const onMic = () => {
    setMenu(false);
    if (phase === "recording") stopRec();
    else if (phase === "speaking") {
      tokenRef.current++;
      window.speechSynthesis?.cancel();
      setPhase("idle");
    } else if (phase === "idle") startRec();
  };

  const copyText = async (id: string, t: string) => {
    try {
      await navigator.clipboard.writeText(t);
      setCopied(id);
      setTimeout(() => setCopied(null), 1500);
    } catch {
      setError("কপি করা যায়নি।");
    }
  };

  const copyAll = () =>
    void copyText(
      "all",
      messages.map((m) => `${m.role === "user" ? "You" : "ALIMXL AI"}: ${m.content}`).join("\n\n"),
    );

  const pasteClip = async () => {
    try {
      const t = await navigator.clipboard.readText();
      if (t) setInput((p) => ((p ? p + "\n" : "") + t).slice(0, MAX_INPUT));
    } catch {
      setError("ক্লিপবোর্ড পড়া যায়নি। লেখার বক্সে Ctrl+V দিয়ে পেস্ট করুন।");
    }
  };

  const clearChat = () => {
    abortRef.current?.abort();
    tokenRef.current++;
    window.speechSynthesis?.cancel();
    setMessages([]);
    setError(null);
    setPhase("idle");
  };

  const t = L[lang];
  const status = phase === "recording" ? t.rec : phase === "thinking" ? t.think : phase === "speaking" ? t.talk : t.tip;
  const micBg =
    phase === "recording"
      ? "bg-red-600 animate-pulse"
      : phase === "speaking"
        ? "bg-emerald-600 animate-pulse"
        : "hover:bg-[#F3F2F1]";

  return (
    <ProGate featureId="ai-assistant">
      <div className="mx-auto flex min-h-dvh max-w-3xl flex-col bg-[#FAF9F8] px-3 pb-3" style={INK}>
        <header className="flex items-center justify-between py-3">
          <div>
            <h1 className="text-lg font-semibold" style={INK}>
              ALIMXL AI
            </h1>
            <p className="text-xs" style={MUTED}>
              বাংলা · English · العربية
            </p>
          </div>
          <div className="flex gap-1">
            <button
              type="button"
              onClick={copyAll}
              disabled={!messages.length}
              aria-label="Copy chat"
              className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-[#EDEBE9] disabled:opacity-40"
              style={INK}
            >
              {copied === "all" ? <Check size={16} /> : <Copy size={16} />}
            </button>
            <button
              type="button"
              onClick={clearChat}
              disabled={!messages.length}
              aria-label="Clear chat"
              className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-[#EDEBE9] disabled:opacity-40"
              style={INK}
            >
              <Trash2 size={16} />
            </button>
          </div>
        </header>

        <main className="flex-1 space-y-3 overflow-y-auto py-2" aria-live="polite">
          {!messages.length && (
            <div className="space-y-2 pt-6">
              {t.sugg.map((s) => (
                <button
                  key={s}
                  type="button"
                  dir="auto"
                  onClick={() => sendRef.current(s, false)}
                  className="block w-full rounded-xl border border-[#E1DFDD] bg-white px-4 py-3 text-start text-sm hover:border-[#6B21A8]"
                  style={INK}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
          {messages.map((m) => (
            <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
              <div className="max-w-[85%]">
                <div
                  dir="auto"
                  className={
                    m.role === "user"
                      ? "whitespace-pre-wrap rounded-2xl bg-[#6B21A8] px-4 py-2 text-sm"
                      : "whitespace-pre-wrap rounded-2xl border border-[#E1DFDD] bg-white px-4 py-2 text-sm"
                  }
                  style={m.role === "user" ? WHITE : INK}
                >
                  {m.content}
                </div>
                <div className={`mt-1 flex items-center gap-1 ${m.role === "user" ? "justify-end" : ""}`}>
                  {m.voice && <Mic size={12} aria-label="voice" style={MUTED} />}
                  <button
                    type="button"
                    onClick={() => void copyText(m.id, m.content)}
                    aria-label="Copy"
                    className="flex h-7 w-7 items-center justify-center rounded hover:bg-[#EDEBE9]"
                    style={MUTED}
                  >
                    {copied === m.id ? <Check size={14} /> : <Copy size={14} />}
                  </button>
                  {m.role === "assistant" && (
                    <button
                      type="button"
                      onClick={() => speak(m.content, lang)}
                      aria-label="Read aloud"
                      className="flex h-7 w-7 items-center justify-center rounded hover:bg-[#EDEBE9]"
                      style={MUTED}
                    >
                      <Volume2 size={14} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          <div ref={endRef} />
        </main>

        {error && (
          <p role="alert" className="pb-1 text-xs" style={{ color: "#A4262C", WebkitTextFillColor: "#A4262C" }}>
            {error}
          </p>
        )}
        <p className="pb-1 text-center text-xs" style={MUTED}>
          {status}
        </p>

        <div className="relative flex items-end gap-1 rounded-2xl border border-[#D2D0CE] bg-white px-2 py-2 shadow-sm">
          <button
            type="button"
            onClick={() => void pasteClip()}
            aria-label="Paste from clipboard"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md hover:bg-[#F3F2F1]"
            style={INK}
          >
            <Plus size={18} />
          </button>
          <textarea
            value={input}
            rows={1}
            dir="auto"
            readOnly={phase === "recording"}
            placeholder={t.ph}
            onChange={(e) => {
              setInput(e.target.value.slice(0, MAX_INPUT));
              e.currentTarget.style.height = "auto";
              e.currentTarget.style.height = Math.min(e.currentTarget.scrollHeight, 160) + "px";
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                sendRef.current(input, false);
              }
            }}
            className="max-h-40 min-h-9 flex-1 resize-none bg-transparent px-1 py-2 text-sm outline-none"
            style={INK}
          />
          <div className="relative flex shrink-0 items-center">
            <button
              type="button"
              onClick={onMic}
              disabled={phase === "thinking"}
              aria-label={phase === "recording" ? "Stop and send" : phase === "speaking" ? "Stop speaking" : "Start voice"}
              className={`flex h-9 w-9 items-center justify-center rounded-full disabled:opacity-60 ${micBg}`}
              style={phase === "recording" || phase === "speaking" ? WHITE : INK}
            >
              {phase === "recording" ? (
                <Square size={14} fill="currentColor" />
              ) : phase === "speaking" ? (
                <Volume2 size={16} />
              ) : phase === "thinking" ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Mic size={18} />
              )}
            </button>
            <button
              type="button"
              onClick={() => setMenu((v) => !v)}
              disabled={phase !== "idle"}
              aria-label="Language"
              aria-expanded={menu}
              className="flex h-9 w-6 items-center justify-center rounded-md hover:bg-[#F3F2F1] disabled:opacity-40"
              style={MUTED}
            >
              <ChevronDown size={14} />
            </button>
            {menu && (
              <ul className="absolute bottom-full right-0 z-10 mb-2 w-36 rounded-lg border border-[#D2D0CE] bg-white py-1 shadow-lg">
                {(Object.keys(L) as Lang[]).map((k) => (
                  <li key={k}>
                    <button
                      type="button"
                      onClick={() => {
                        setLang(k);
                        setMenu(false);
                      }}
                      className="flex w-full items-center justify-between px-3 py-2 text-sm hover:bg-[#F3F2F1]"
                      style={INK}
                    >
                      {L[k].label}
                      {k === lang && <Check size={14} />}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <button
            type="button"
            onClick={() => sendRef.current(input, false)}
            disabled={phase !== "idle" || !input.trim()}
            aria-label="Send"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#6B21A8] disabled:opacity-40"
            style={WHITE}
          >
            <Send size={16} />
          </button>
        </div>
      </div>
    </ProGate>
  );
}
