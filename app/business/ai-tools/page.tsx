"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { Check, ChevronDown, Copy, Loader2, Menu, Mic, Plus, Search, Send, Trash2, Volume2, X } from "lucide-react";
import { getStoredLicenseCode } from "../../../lib/license";
import ProGate from "../../../components/ProGate";
import VoiceButton from "../../../components/VoiceButton";

type Lang = "bn" | "en" | "ar";
interface Msg {
  id: string;
  role: "user" | "assistant";
  content: string;
  voice?: boolean;
}
interface Chat {
  id: string;
  title: string;
  updated: number;
  messages: Msg[];
}
interface LangPack {
  label: string;
  speech: string;
  name: string;
  ph: string;
  think: string;
  tip: string;
  greet: string;
  newChat: string;
  search: string;
  chats: string;
  noChats: string;
  guest: string;
  sugg: string[];
}

const MAX_INPUT = 2800;
const MAX_HISTORY = 12;
const MAX_CHATS = 50;
const KEY_CHATS = "alimxl_ai_chats_v2";
const KEY_OLD = "alimxl_ai_chat_v1";
const KEY_LANG = "alimxl_ai_lang_v1";
const INK = { color: "#1F1E1D", WebkitTextFillColor: "#1F1E1D" } as const;
const MUTED = { color: "#6B6A66", WebkitTextFillColor: "#6B6A66" } as const;
const WHITE = { color: "#FFFFFF", WebkitTextFillColor: "#FFFFFF" } as const;

const L: Record<Lang, LangPack> = {
  bn: {
    label: "বাংলা",
    speech: "bn-BD",
    name: "Bengali",
    ph: "একটি বার্তা লিখুন…",
    think: "AI ভাবছে…",
    tip: "মাইকে ১ বার ক্লিক করে বললে লেখা হবে; ২ বার ক্লিক করলে লাইভ কথোপকথন",
    greet: "আজ কীভাবে সাহায্য করতে পারি?",
    newChat: "নতুন চ্যাট",
    search: "চ্যাট খুঁজুন",
    chats: "চ্যাট",
    noChats: "কোনো চ্যাট নেই",
    guest: "লগইন তথ্য পাওয়া যায়নি",
    sugg: ["ALIMXL-এ কী কী মডিউল আছে?", "Salary Sheet কীভাবে ব্যবহার করব?", "Zakat হিসাব কীভাবে করব?"],
  },
  en: {
    label: "English",
    speech: "en-US",
    name: "English",
    ph: "Write a message…",
    think: "AI is thinking…",
    tip: "Click the mic once to dictate; double-click for live voice conversation",
    greet: "How can I help you today?",
    newChat: "New chat",
    search: "Search chats",
    chats: "Chats",
    noChats: "No chats yet",
    guest: "Sign-in info not available",
    sugg: ["What modules does ALIMXL have?", "How do I use the Salary Sheet?", "How do I calculate Zakat?"],
  },
  ar: {
    label: "العربية",
    speech: "ar-SA",
    name: "Arabic",
    ph: "اكتب رسالة…",
    think: "الذكاء الاصطناعي يفكر…",
    tip: "اضغط على الميكروفون مرة للإملاء، ومرتين للمحادثة الصوتية المباشرة",
    greet: "كيف يمكنني مساعدتك اليوم؟",
    newChat: "محادثة جديدة",
    search: "ابحث في المحادثات",
    chats: "المحادثات",
    noChats: "لا توجد محادثات",
    guest: "معلومات الدخول غير متاحة",
    sugg: ["ما هي وحدات ALIMXL؟", "كيف أستخدم كشف الرواتب؟", "كيف أحسب الزكاة؟"],
  },
};

const uid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
const makeTitle = (s: string) => s.replace(/\s+/g, " ").trim().slice(0, 40) || "Chat";

function isMsg(m: unknown): m is Msg {
  if (typeof m !== "object" || m === null) return false;
  const r = m as Record<string, unknown>;
  return typeof r.id === "string" && typeof r.content === "string" && (r.role === "user" || r.role === "assistant");
}

function isChat(c: unknown): c is Chat {
  if (typeof c !== "object" || c === null) return false;
  const r = c as Record<string, unknown>;
  return (
    typeof r.id === "string" &&
    typeof r.title === "string" &&
    typeof r.updated === "number" &&
    Array.isArray(r.messages) &&
    r.messages.every(isMsg)
  );
}

function pickEmail(d: unknown): string | null {
  if (typeof d !== "object" || d === null) return null;
  const r = d as Record<string, unknown>;
  if (typeof r.email === "string") return r.email;
  for (const k of ["user", "session", "account"]) {
    const v = r[k];
    if (typeof v === "object" && v !== null) {
      const e = (v as Record<string, unknown>).email;
      if (typeof e === "string") return e;
    }
  }
  return null;
}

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

function inline(s: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|`[^`]+`)/g;
  let last = 0;
  let k = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(s))) {
    if (m.index > last) out.push(s.slice(last, m.index));
    const tok = m[0];
    if (tok.startsWith("**")) out.push(<strong key={k++}>{tok.slice(2, -2)}</strong>);
    else
      out.push(
        <code key={k++} className="rounded bg-[#EDEAE0] px-1 text-[12px]">
          {tok.slice(1, -1)}
        </code>,
      );
    last = m.index + tok.length;
  }
  if (last < s.length) out.push(s.slice(last));
  return out;
}

function Rich({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((ln, i) => (
        <div key={i} className={ln.trim() === "" ? "h-2" : ""}>
          {inline(ln.replace(/^(\s*)-\s+/, "$1• "))}
        </div>
      ))}
    </>
  );
}

export default function AiToolsPage() {
  const [lang, setLang] = useState<Lang>(() => {
    if (typeof window === "undefined") return "bn";
    const stored = window.localStorage.getItem(KEY_LANG);
    return stored === "bn" || stored === "en" || stored === "ar" ? stored : "bn";
  });
  const [chats, setChats] = useState<Chat[]>(() => {
    if (typeof window === "undefined") return [];
    try {
      let list: Chat[] = [];
      const raw = window.localStorage.getItem(KEY_CHATS);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) list = parsed.filter(isChat);
      } else {
        const old = window.localStorage.getItem(KEY_OLD);
        if (old) {
          const parsed: unknown = JSON.parse(old);
          if (Array.isArray(parsed)) {
            const messages = parsed.filter(isMsg);
            const firstUser = messages.find((m) => m.role === "user");
            if (firstUser) {
              list = [{ id: uid(), title: makeTitle(firstUser.content), updated: Date.now(), messages }];
            }
          }
        }
      }
      return list.slice(0, MAX_CHATS);
    } catch {
      return [];
    }
  });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [email, setEmail] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const busyRef = useRef(false);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const taRef = useRef<HTMLTextAreaElement | null>(null);
  const chatsRef = useRef<Chat[]>([]);
  const activeRef = useRef<string | null>(null);
  const langRef = useRef<Lang>("bn");

  useEffect(() => {
    chatsRef.current = chats;
    activeRef.current = activeId;
    langRef.current = lang;
  });

  useEffect(() => {
    try {
      localStorage.setItem(KEY_CHATS, JSON.stringify(chats.slice(0, MAX_CHATS)));
      localStorage.setItem(KEY_LANG, lang);
    } catch {}
  }, [chats, lang]);

  useEffect(() => {
    let alive = true;
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d: unknown) => {
        if (alive) setEmail(pickEmail(d));
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const messages = useMemo(() => chats.find((c) => c.id === activeId)?.messages ?? [], [chats, activeId]);
  const activeTitle = useMemo(() => chats.find((c) => c.id === activeId)?.title ?? "", [chats, activeId]);

  const shown = useMemo(() => {
    const sorted = [...chats].sort((a, b) => b.updated - a.updated);
    const q = query.trim().toLowerCase();
    if (!q) return sorted;
    return sorted.filter(
      (c) => c.title.toLowerCase().includes(q) || c.messages.some((m) => m.content.toLowerCase().includes(q)),
    );
  }, [chats, query]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, loading, activeId]);

  useEffect(() => {
    if (!input && taRef.current) taRef.current.style.height = "auto";
  }, [input]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    };
  }, []);

  const speak = useCallback((text: string, l: Lang) => {
    const synth = typeof window !== "undefined" ? window.speechSynthesis : undefined;
    if (!synth) {
      setError("এই ব্রাউজারে ভয়েস আউটপুট নেই।");
      return;
    }
    synth.cancel();
    const parts = chunks(stripForSpeech(text).slice(0, 3000));
    if (!parts.length) return;
    const voices = synth.getVoices();
    const code = L[l].speech.toLowerCase();
    const voice =
      voices.find((v) => v.lang.toLowerCase().replace("_", "-") === code) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(code.slice(0, 2)));
    if (!voice && voices.length > 0 && l !== "en") {
      setError(`এই ডিভাইসে ${L[l].label} ভয়েস ইনস্টল নেই; ডিভাইসের ভয়েস/ভাষা সেটিংস দেখুন।`);
    }
    parts.forEach((p) => {
      const u = new SpeechSynthesisUtterance(p);
      u.lang = L[l].speech;
      if (voice) u.voice = voice;
      synth.speak(u);
    });
  }, []);

  const send = useCallback(async (text: string, viaVoice: boolean): Promise<string | null> => {
    const raw = text.trim();
    if (!raw || busyRef.current) return null;
    busyRef.current = true;
    const l = langRef.current;
    const content = raw.slice(0, MAX_INPUT);
    const user: Msg = { id: uid(), role: "user", content, voice: viaVoice };

    const existing = activeRef.current ? chatsRef.current.find((c) => c.id === activeRef.current) : undefined;
    const isNew = !existing;
    const chatId = existing ? existing.id : uid();
    if (existing) {
      setChats((prev) =>
        prev.map((c) => (c.id === chatId ? { ...c, updated: Date.now(), messages: [...c.messages, user] } : c)),
      );
    } else {
      const created: Chat = { id: chatId, title: makeTitle(content), updated: Date.now(), messages: [user] };
      setChats((prev) => [created, ...prev].slice(0, MAX_CHATS));
      setActiveId(chatId);
      activeRef.current = chatId;
    }
    const history = [...(existing?.messages ?? []), user];

    setInput("");
    setError(raw.length > MAX_INPUT ? `লেখা ${MAX_INPUT} অক্ষরে কাটা হয়েছে।` : null);
    setLoading(true);

    const controller = new AbortController();
    abortRef.current = controller;
    const payload = history.slice(-MAX_HISTORY).map((m, i, arr) => ({
      role: m.role,
      content: i === arr.length - 1 ? `${m.content}\n\n[Reply in ${L[l].name}]` : m.content.slice(0, 3900),
    }));

    const fail = (message: string): null => {
      setError(message);
      setChats((prev) =>
        prev
          .map((c) => (c.id === chatId ? { ...c, messages: c.messages.filter((m) => m.id !== user.id) } : c))
          .filter((c) => c.messages.length > 0),
      );
      if (isNew) {
        setActiveId(null);
        activeRef.current = null;
      }
      setInput(content);
      return null;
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
        return fail(typeof rec.error === "string" ? rec.error : "AI উত্তর দিতে পারেনি। আবার চেষ্টা করুন।");
      }
      const reply = rec.reply;
      setChats((prev) =>
        prev.map((c) =>
          c.id === chatId
            ? { ...c, updated: Date.now(), messages: [...c.messages, { id: uid(), role: "assistant", content: reply }] }
            : c,
        ),
      );
      return reply;
    } catch (e) {
      if (e instanceof DOMException && e.name === "AbortError") return null;
      return fail("নেটওয়ার্ক সমস্যা। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।");
    } finally {
      busyRef.current = false;
      setLoading(false);
    }
  }, []);

  const askForVoice = async (text: string): Promise<string | null> => {
    const reply = await send(text, true);
    return reply ? stripForSpeech(reply) : null;
  };

  const newChat = () => {
    window.speechSynthesis?.cancel();
    setActiveId(null);
    activeRef.current = null;
    setInput("");
    setError(null);
    setSidebarOpen(false);
  };

  const selectChat = (id: string) => {
    window.speechSynthesis?.cancel();
    setActiveId(id);
    setError(null);
    setSidebarOpen(false);
  };

  const deleteChat = (id: string) => {
    if (!window.confirm("এই চ্যাটটি মুছে ফেলবেন?")) return;
    setChats((prev) => prev.filter((c) => c.id !== id));
    if (activeRef.current === id) {
      setActiveId(null);
      activeRef.current = null;
    }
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

  const t = L[lang];

  return (
    <ProGate featureId="ai-assistant">
      <div className="flex h-dvh bg-[#FAF9F5]" style={INK}>
        {sidebarOpen && (
          <div className="fixed inset-0 z-20 bg-black/30 md:hidden" onClick={() => setSidebarOpen(false)} aria-hidden="true" />
        )}

        <aside
          className={`fixed inset-y-0 left-0 z-30 flex w-72 flex-col border-r border-[#E5E2D8] bg-[#F0EEE6] transition-transform md:static md:translate-x-0 ${
            sidebarOpen ? "translate-x-0" : "-translate-x-full"
          }`}
        >
          <div className="flex items-center justify-between px-4 py-4">
            <span className="font-serif text-xl font-semibold" style={INK}>
              ALIMXL AI
            </span>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-md hover:bg-[#E4E1D6] md:hidden"
              style={INK}
            >
              <X size={16} />
            </button>
          </div>

          <div className="space-y-2 px-3">
            <button
              type="button"
              onClick={newChat}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium hover:bg-[#E4E1D6]"
              style={INK}
            >
              <Plus size={16} />
              {t.newChat}
            </button>
            <div className="flex items-center gap-2 rounded-lg border border-[#E5E2D8] bg-[#FAF9F5] px-3 py-1.5">
              <Search size={14} style={MUTED} />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.search}
                dir="auto"
                className="w-full bg-transparent text-sm outline-none"
                style={INK}
              />
            </div>
          </div>

          <p className="px-4 pb-1 pt-4 text-xs font-medium uppercase tracking-wide" style={MUTED}>
            {t.chats}
          </p>
          <ul className="flex-1 space-y-0.5 overflow-y-auto px-2">
            {shown.length === 0 && (
              <li className="px-3 py-2 text-sm" style={MUTED}>
                {t.noChats}
              </li>
            )}
            {shown.map((c) => (
              <li key={c.id} className="group relative">
                <button
                  type="button"
                  onClick={() => selectChat(c.id)}
                  dir="auto"
                  title={c.title}
                  className={`block w-full truncate rounded-lg px-3 py-2 pr-9 text-start text-sm ${
                    c.id === activeId ? "bg-[#E4E1D6]" : "hover:bg-[#E9E6DB]"
                  }`}
                  style={INK}
                >
                  {c.title}
                </button>
                <button
                  type="button"
                  onClick={() => deleteChat(c.id)}
                  aria-label="Delete chat"
                  className={`absolute right-1 top-1/2 h-7 w-7 -translate-y-1/2 items-center justify-center rounded-md hover:bg-[#D9D5C7] ${
                    c.id === activeId ? "flex" : "hidden group-hover:flex"
                  }`}
                  style={MUTED}
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>

          <div className="border-t border-[#E5E2D8] px-3 pb-16 pt-3">
            <div className="flex items-center gap-2">
              <div
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#6B21A8] text-sm font-semibold"
                style={WHITE}
              >
                {(email ?? "?").charAt(0).toUpperCase()}
              </div>
              <p className="min-w-0 truncate text-sm" style={INK} title={email ?? ""}>
                {email ?? t.guest}
              </p>
            </div>
          </div>
        </aside>

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex items-center justify-between gap-2 px-4 py-3">
            <div className="flex min-w-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                aria-label="Menu"
                className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-[#EDEAE0] md:hidden"
                style={INK}
              >
                <Menu size={18} />
              </button>
              <h1 className="truncate text-sm font-medium" dir="auto" style={INK}>
                {activeTitle || t.newChat}
              </h1>
            </div>
            <button
              type="button"
              onClick={copyAll}
              disabled={!messages.length}
              aria-label="Copy chat"
              className="flex h-9 w-9 items-center justify-center rounded-md hover:bg-[#EDEAE0] disabled:opacity-40"
              style={INK}
            >
              {copied === "all" ? <Check size={16} /> : <Copy size={16} />}
            </button>
          </header>

          <main className="flex-1 overflow-y-auto" aria-live="polite">
            <div className="mx-auto w-full max-w-3xl space-y-5 px-4 py-4">
              {!messages.length && (
                <div className="flex flex-col items-center pt-16 text-center">
                  <h2 className="font-serif text-3xl" dir="auto" style={INK}>
                    {t.greet}
                  </h2>
                  <div className="mt-8 flex flex-wrap justify-center gap-2">
                    {t.sugg.map((s) => (
                      <button
                        key={s}
                        type="button"
                        dir="auto"
                        onClick={() => void send(s, false)}
                        className="rounded-full border border-[#E5E2D8] bg-white px-4 py-2 text-sm hover:border-[#6B21A8]"
                        style={INK}
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
              {messages.map((m) => (
                <div key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                  <div className={m.role === "user" ? "max-w-[85%]" : "w-full"}>
                    <div
                      dir="auto"
                      className={
                        m.role === "user"
                          ? "whitespace-pre-wrap rounded-2xl bg-[#EDEAE0] px-4 py-2 text-sm"
                          : "whitespace-pre-wrap px-1 py-1 text-sm leading-7"
                      }
                      style={INK}
                    >
                      {m.role === "user" ? m.content : <Rich text={m.content} />}
                    </div>
                    <div className={`mt-1 flex items-center gap-1 ${m.role === "user" ? "justify-end" : ""}`}>
                      {m.voice && <Mic size={12} aria-label="voice" style={MUTED} />}
                      <button
                        type="button"
                        onClick={() => void copyText(m.id, m.content)}
                        aria-label="Copy"
                        className="flex h-7 w-7 items-center justify-center rounded hover:bg-[#EDEAE0]"
                        style={MUTED}
                      >
                        {copied === m.id ? <Check size={14} /> : <Copy size={14} />}
                      </button>
                      {m.role === "assistant" && (
                        <button
                          type="button"
                          onClick={() => speak(m.content, lang)}
                          aria-label="Read aloud"
                          className="flex h-7 w-7 items-center justify-center rounded hover:bg-[#EDEAE0]"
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
            </div>
          </main>

          <div className="mx-auto w-full max-w-3xl px-4 pb-3">
            {error && (
              <p role="alert" className="pb-1 text-xs" style={{ color: "#A4262C", WebkitTextFillColor: "#A4262C" }}>
                {error}
              </p>
            )}
            <p className="pb-1 text-center text-xs" style={MUTED}>
              {loading ? t.think : t.tip}
            </p>

            <div className="relative flex items-end gap-1 rounded-2xl border border-[#E5E2D8] bg-white px-2 py-2 shadow-sm">
              <button
                type="button"
                onClick={() => void pasteClip()}
                aria-label="Paste from clipboard"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md hover:bg-[#F0EEE6]"
                style={INK}
              >
                <Plus size={18} />
              </button>
              <textarea
                ref={taRef}
                value={input}
                rows={1}
                dir="auto"
                placeholder={t.ph}
                onChange={(e) => {
                  setInput(e.target.value.slice(0, MAX_INPUT));
                  e.currentTarget.style.height = "auto";
                  e.currentTarget.style.height = Math.min(e.currentTarget.scrollHeight, 160) + "px";
                }}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void send(input, false);
                  }
                }}
                className="max-h-40 min-h-9 flex-1 resize-none bg-transparent px-1 py-2 text-sm outline-none"
                style={INK}
              />
              <div className="relative flex shrink-0 items-center">
                <VoiceButton
                  lang={t.speech}
                  onTranscript={(tx) => setInput((prev) => ((prev ? prev + " " : "") + tx).slice(0, MAX_INPUT))}
                  onAsk={askForVoice}
                  onNotice={(msg) => setError(msg)}
                />
                <button
                  type="button"
                  onClick={() => setMenu((v) => !v)}
                  aria-label="Language"
                  aria-expanded={menu}
                  className="flex h-9 w-6 items-center justify-center rounded-md hover:bg-[#F0EEE6]"
                  style={MUTED}
                >
                  <ChevronDown size={14} />
                </button>
                {menu && (
                  <ul className="absolute bottom-full right-0 z-10 mb-2 w-36 rounded-lg border border-[#E5E2D8] bg-white py-1 shadow-lg">
                    {(Object.keys(L) as Lang[]).map((k) => (
                      <li key={k}>
                        <button
                          type="button"
                          onClick={() => {
                            setLang(k);
                            setMenu(false);
                          }}
                          className="flex w-full items-center justify-between px-3 py-2 text-sm hover:bg-[#F0EEE6]"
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
                onClick={() => void send(input, false)}
                disabled={loading || !input.trim()}
                aria-label="Send"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#6B21A8] disabled:opacity-40"
                style={WHITE}
              >
                {loading ? <Loader2 size={16} className="animate-spin" /> : <Send size={16} />}
              </button>
            </div>
          </div>
        </section>
      </div>
    </ProGate>
  );
}
