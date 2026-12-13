"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { getStoredLicenseCode } from "../lib/license";
import { useSessionUser } from "../lib/use-session";
import { usePlan } from "../lib/use-plan";
import { ENGLISH_TOPIC_IDS, type EnglishUiLang } from "../lib/ai/english-prompt";

type Lang = EnglishUiLang;
type TopicId = (typeof ENGLISH_TOPIC_IDS)[number];

interface Msg {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface Chat {
  id: string;
  title: string;
  pinned: boolean;
  group: string;
  updated: number;
  topic: string;
  messages: Msg[];
}

interface Fix {
  wrong: string;
  right: string;
  why: string;
}

interface Parsed {
  ask: string;
  en: string;
  pron: string;
  meaning: string;
  fixes: Fix[];
}

interface Dict {
  home: string;
  title: string;
  subtitle: string;
  newChat: string;
  search: string;
  pinnedHeading: string;
  chatsHeading: string;
  noChats: string;
  pin: string;
  unpin: string;
  rename: string;
  moveGroup: string;
  removeGroup: string;
  del: string;
  delConfirm: string;
  delAll: string;
  delAllConfirm: string;
  renamePrompt: string;
  groupPrompt: string;
  placeholder: string;
  send: string;
  listen: string;
  help: string;
  usage: string;
  storageNote: string;
  disclaimer: string;
  greeting: string;
  greetingSub: string;
  correction: string;
  mic: string;
  micStop: string;
  micUnsupported: string;
  thinking: string;
  language: string;
  menu: string;
  errorGeneric: string;
  signedInAs: string;
  signIn: string;
  share: string;
  copy: string;
  copied: string;
  question: string;
  answer: string;
  level: string;
  levelBeginner: string;
  levelIntermediate: string;
  levelAdvanced: string;
  liveListen: string;
  liveThink: string;
  liveSpeak: string;
  liveTip: string;
  liveDenied: string;
  liveIdle: string;
}

// __LEVEL_DONE__
type Level = "beginner" | "intermediate" | "advanced";
const LEVELS: Level[] = ["beginner", "intermediate", "advanced"];
const LEVEL_KEY = "alimxl-english-level";
const CHATS_KEY = "alimxl-english-chats-v1";
const LANG_KEY = "alimxl-english-lang";
const HELP_KEY = "alimxl-english-help";
const USAGE_KEY = "alimxl-english-usage-v1";
const DAILY_LIMIT = 10;
const MAX_INPUT = 1000;
const MAX_HISTORY = 10;
const MAX_CHATS = 60;

const tone = (c: string) => ({ color: c, WebkitTextFillColor: c });
const INK = tone("#0B2E17");
const MUTED = tone("#4B6355");
const WHITE = tone("#FFFFFF");
const RED = tone("#B3261E");
const GOLD = tone("#F8D150");

const TEXT: Record<Lang, Dict> = {
  en: {
    home: "Home",
    title: "Business English",
    subtitle: "Speak or write in Bangla, English or Arabic. Get the answer in English.",
    newChat: "New chat",
    search: "Search chats",
    pinnedHeading: "Pinned",
    chatsHeading: "Your chats",
    noChats: "No chats yet",
    pin: "Pin",
    unpin: "Unpin",
    rename: "Rename",
    moveGroup: "Move to group",
    removeGroup: "Remove from group",
    del: "Delete",
    delConfirm: "Delete this chat from this device? This cannot be undone.",
    delAllConfirm: "Delete ALL chats from this device? This cannot be undone.",
    delAll: "Delete all chats",
    renamePrompt: "New name for this chat",
    groupPrompt: "Group name (for example: Customers)",
    placeholder: "Type here in Bangla, English or Arabic...",
    send: "Send",
    listen: "Listen",
    help: "Show help",
    usage: "today",
    storageNote: "Chats are saved only in this browser on this device.",
    disclaimer: "Practice help only. This is not legal or tax advice.",
    greeting: "What do you want to say today?",
    greetingSub: "Pick a topic or type your own sentence.",
    correction: "Correction",
    mic: "Speak",
    micStop: "Stop",
    micUnsupported: "Voice input is not supported in this browser. Please type.",
    thinking: "Thinking...",
    language: "Language",
    menu: "Menu",
    errorGeneric: "Could not get an answer. Please try again.",
    signedInAs: "Signed in as",
    signIn: "Sign in",
    share: "Share",
    copy: "Copy",
    copied: "Copied",
    question: "Question",
    answer: "Answer",
    level: "Level",
    levelBeginner: "Beginner",
    levelIntermediate: "Intermediate",
    levelAdvanced: "Advanced",
    liveListen: "Live: speak now...",
    liveThink: "Live: thinking...",
    liveSpeak: "Live: AI is speaking...",
    liveTip: "1st click: record. 2nd click: live talk. 3rd click: stop.",
    liveDenied: "Microphone is blocked. Allow the microphone in your browser and try again.",
    liveIdle: "Live talk stopped because no voice was heard for a long time.",
  },
  bn: {
    home: "হোম",
    title: "ব্যবসায়িক ইংরেজি",
    subtitle: "বাংলা, ইংরেজি বা আরবিতে বলুন বা লিখুন। উত্তর পাবেন ইংরেজিতে।",
    newChat: "নতুন কথোপকথন",
    search: "কথোপকথন খুঁজুন",
    pinnedHeading: "পিন করা",
    chatsHeading: "আপনার কথোপকথন",
    noChats: "এখনো কোনো কথোপকথন নেই",
    pin: "পিন করুন",
    unpin: "পিন সরান",
    rename: "নাম বদলান",
    moveGroup: "গ্রুপে সরান",
    removeGroup: "গ্রুপ থেকে সরান",
    del: "মুছুন",
    delConfirm: "এই কথোপকথনটি এই ডিভাইস থেকে মুছে ফেলবেন? আর ফেরানো যাবে না।",
    delAllConfirm: "এই ডিভাইস থেকে সব কথোপকথন মুছে ফেলবেন? আর ফেরানো যাবে না।",
    delAll: "সব কথোপকথন মুছুন",
    renamePrompt: "এই কথোপকথনের নতুন নাম",
    groupPrompt: "গ্রুপের নাম (যেমন: ক্রেতা)",
    placeholder: "বাংলা, ইংরেজি বা আরবিতে লিখুন...",
    send: "পাঠান",
    listen: "শুনুন",
    help: "সাহায্য দেখান",
    usage: "আজ",
    storageNote: "কথোপকথন শুধু এই ডিভাইসের এই ব্রাউজারে সেভ থাকে।",
    disclaimer: "এটি শুধু অনুশীলনের সহায়ক। আইনি বা কর পরামর্শ নয়।",
    greeting: "আজ কী বলতে চান?",
    greetingSub: "একটি বিষয় বেছে নিন, অথবা নিজের বাক্য লিখুন।",
    correction: "শুদ্ধিকরণ",
    mic: "বলুন",
    micStop: "থামুন",
    micUnsupported: "এই ব্রাউজারে ভয়েস ইনপুট চলে না। অনুগ্রহ করে লিখুন।",
    thinking: "ভাবছি...",
    language: "ভাষা",
    menu: "মেনু",
    errorGeneric: "উত্তর পাওয়া যায়নি। আবার চেষ্টা করুন।",
    signedInAs: "লগইন করা অ্যাকাউন্ট",
    signIn: "লগইন করুন",
    share: "শেয়ার",
    copy: "কপি",
    copied: "কপি হয়েছে",
    question: "প্রশ্ন",
    answer: "উত্তর",
    level: "স্তর",
    levelBeginner: "শুরু",
    levelIntermediate: "মাঝারি",
    levelAdvanced: "উন্নত",
    liveListen: "লাইভ: এখন বলুন...",
    liveThink: "লাইভ: ভাবছে...",
    liveSpeak: "লাইভ: AI বলছে...",
    liveTip: "১ম ক্লিকে রেকর্ডিং, ২য় ক্লিকে লাইভ কথা, ৩য় ক্লিকে বন্ধ।",
    liveDenied: "মাইক্রোফোন বন্ধ করা আছে। ব্রাউজারে মাইক্রোফোনের অনুমতি দিয়ে আবার চেষ্টা করুন।",
    liveIdle: "অনেকক্ষণ কোনো কথা শোনা যায়নি, তাই লাইভ কথা বন্ধ হয়েছে।",
  },
  ar: {
    home: "الرئيسية",
    title: "الإنجليزية للأعمال",
    subtitle: "تحدث أو اكتب بالبنغالية أو الإنجليزية أو العربية. ستحصل على الجواب بالإنجليزية.",
    newChat: "محادثة جديدة",
    search: "ابحث في المحادثات",
    pinnedHeading: "المثبتة",
    chatsHeading: "محادثاتك",
    noChats: "لا توجد محادثات بعد",
    pin: "تثبيت",
    unpin: "إلغاء التثبيت",
    rename: "إعادة تسمية",
    moveGroup: "نقل إلى مجموعة",
    removeGroup: "إزالة من المجموعة",
    del: "حذف",
    delConfirm: "هل تريد حذف هذه المحادثة من هذا الجهاز؟ لا يمكن التراجع.",
    delAllConfirm: "هل تريد حذف كل المحادثات من هذا الجهاز؟ لا يمكن التراجع.",
    delAll: "حذف كل المحادثات",
    renamePrompt: "الاسم الجديد للمحادثة",
    groupPrompt: "اسم المجموعة (مثال: العملاء)",
    placeholder: "اكتب بالبنغالية أو الإنجليزية أو العربية...",
    send: "إرسال",
    listen: "استمع",
    help: "إظهار المساعدة",
    usage: "اليوم",
    storageNote: "تُحفظ المحادثات في هذا المتصفح على هذا الجهاز فقط.",
    disclaimer: "للتدريب فقط. ليست استشارة قانونية أو ضريبية.",
    greeting: "ماذا تريد أن تقول اليوم؟",
    greetingSub: "اختر موضوعاً أو اكتب جملتك.",
    correction: "تصحيح",
    mic: "تحدث",
    micStop: "إيقاف",
    micUnsupported: "الإدخال الصوتي غير مدعوم في هذا المتصفح. يرجى الكتابة.",
    thinking: "جارٍ التفكير...",
    language: "اللغة",
    menu: "القائمة",
    errorGeneric: "تعذر الحصول على جواب. حاول مرة أخرى.",
    signedInAs: "الحساب المسجل",
    signIn: "تسجيل الدخول",
    share: "مشاركة",
    copy: "نسخ",
    copied: "تم النسخ",
    question: "السؤال",
    answer: "الجواب",
    level: "المستوى",
    levelBeginner: "مبتدئ",
    levelIntermediate: "متوسط",
    levelAdvanced: "متقدم",
    liveListen: "مباشر: تحدث الآن...",
    liveThink: "مباشر: يفكر...",
    liveSpeak: "مباشر: الذكاء الاصطناعي يتحدث...",
    liveTip: "النقرة الأولى: تسجيل. الثانية: محادثة مباشرة. الثالثة: إيقاف.",
    liveDenied: "الميكروفون محظور. اسمح بالميكروفون في المتصفح وحاول مرة أخرى.",
    liveIdle: "توقفت المحادثة المباشرة لأنه لم يُسمع صوت لفترة طويلة.",
  },
};

const TOPIC_NAME: Record<Lang, Record<TopicId, string>> = {
  en: {
    "owner-staff": "Owner and staff",
    customers: "Customers",
    suppliers: "Suppliers and deals",
    emails: "Emails",
    "phone-meetings": "Phone and meetings",
  },
  bn: {
    "owner-staff": "মালিক ও কর্মচারী",
    customers: "ক্রেতা",
    suppliers: "সরবরাহকারী ও ডিল",
    emails: "ইমেইল",
    "phone-meetings": "ফোন ও মিটিং",
  },
  ar: {
    "owner-staff": "المالك والموظفون",
    customers: "العملاء",
    suppliers: "الموردون والصفقات",
    emails: "البريد الإلكتروني",
    "phone-meetings": "الهاتف والاجتماعات",
  },
};

const TOPIC_STARTER: Record<Lang, Record<TopicId, string>> = {
  en: {
    "owner-staff": "I want to give my employee a task. How do I say it in English?",
    customers: "A customer asks for a discount. How do I answer?",
    suppliers: "I want to ask a supplier for a quotation. What do I say?",
    emails: "Help me write a short email to confirm an order.",
    "phone-meetings": "How do I answer a business phone call in English?",
  },
  bn: {
    "owner-staff": "আমি কর্মচারীকে একটি কাজ বুঝিয়ে দিতে চাই। ইংরেজিতে কীভাবে বলব?",
    customers: "একজন ক্রেতা ছাড় চাইছেন। আমি কীভাবে উত্তর দেব?",
    suppliers: "আমি সরবরাহকারীর কাছে কোটেশন চাইতে চাই। কী বলব?",
    emails: "অর্ডার নিশ্চিত করার একটি ছোট ইমেইল লিখতে সাহায্য করুন।",
    "phone-meetings": "ব্যবসার ফোন ধরে ইংরেজিতে কীভাবে কথা বলব?",
  },
  ar: {
    "owner-staff": "أريد أن أعطي موظفي مهمة. كيف أقولها بالإنجليزية؟",
    customers: "عميل يطلب خصماً. كيف أرد؟",
    suppliers: "أريد أن أطلب عرض سعر من مورد. ماذا أقول؟",
    emails: "ساعدني في كتابة بريد قصير لتأكيد طلب.",
    "phone-meetings": "كيف أرد على مكالمة عمل بالإنجليزية؟",
  },
};

const LANG_LABEL: Record<Lang, string> = { en: "English", bn: "বাংলা", ar: "العربية" };
const SPEECH_LANG: Record<Lang, string> = { en: "en-US", bn: "bn-BD", ar: "ar-SA" };

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const dhakaDay = () => new Date(Date.now() + 6 * 3600 * 1000).toISOString().slice(0, 10);

function parseFix(text: string): Fix {
  const [pair, ...rest] = text.split("|");
  const [wrong, ...right] = pair.split("=>");
  return { wrong: wrong.trim(), right: right.join("=>").trim(), why: rest.join("|").trim() };
}

function parseReply(raw: string): Parsed | null {
  const out: Parsed = { ask: "", en: "", pron: "", meaning: "", fixes: [] };
  let cur: "ask" | "en" | "pron" | "meaning" | "fix" | null = null;
  for (const line of raw.replace(/\r/g, "").split("\n")) {
    const m = line.match(/^\s*(ASK|EN|PRON|MEANING|FIX)\s*:\s*(.*)$/i);
    if (m) {
      const tag = m[1].toUpperCase();
      const text = m[2].trim();
      if (tag === "ASK") {
        cur = "ask";
        out.ask = text;
      } else if (tag === "EN") {
        cur = "en";
        out.en = text;
      } else if (tag === "PRON") {
        cur = "pron";
        out.pron = text;
      } else if (tag === "MEANING") {
        cur = "meaning";
        out.meaning = text;
      } else {
        cur = "fix";
        out.fixes.push(parseFix(text));
      }
    } else if (cur && line.trim()) {
      if (cur === "fix") {
        const f = out.fixes[out.fixes.length - 1];
        if (f) f.why = (f.why + " " + line.trim()).trim();
      } else {
        out[cur] = (out[cur] + " " + line.trim()).trim();
      }
    }
  }
  return out.en ? out : null;
}

function isChat(value: unknown): value is Chat {
  if (typeof value !== "object" || value === null) return false;
  const c = value as Record<string, unknown>;
  return typeof c.id === "string" && typeof c.title === "string" && Array.isArray(c.messages);
}

interface Recognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getRecognition(): (new () => Recognition) | null {
  if (typeof window === "undefined") return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => Recognition;
    webkitSpeechRecognition?: new () => Recognition;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

type VoiceKind = "male" | "female";

const sleep = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

async function fetchVoiceClip(text: string, voice: VoiceKind, signal: AbortSignal): Promise<string | null> {
  try {
    const res = await fetch("/api/ai/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-alimxl-license": getStoredLicenseCode() },
      body: JSON.stringify({ text: text.slice(0, 500), voice }),
      signal,
      cache: "no-store",
    });
    if (!res.ok) return null;
    const blob = await res.blob();
    return blob.size > 0 ? URL.createObjectURL(blob) : null;
  } catch {
    return null;
  }
}

function playClip(url: string, holder: { current: HTMLAudioElement | null }): Promise<boolean> {
  return new Promise((resolve) => {
    const audio = new Audio(url);
    holder.current = audio;
    audio.onended = () => {
      URL.revokeObjectURL(url);
      resolve(true);
    };
    audio.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(false);
    };
    audio.play().catch(() => {
      URL.revokeObjectURL(url);
      resolve(false);
    });
  });
}

function speakBrowser(text: string, voice: VoiceKind): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === "undefined" || !window.speechSynthesis) {
      resolve();
      return;
    }
    const maleName = /(david|mark|guy|daniel|james|george|alex|male)/i;
    const femaleName = /(zira|aria|jenny|samantha|susan|hazel|karen|female)/i;
    const english = window.speechSynthesis.getVoices().filter((v) => v.lang.toLowerCase().startsWith("en"));
    const pick =
      voice === "male"
        ? english.find((v) => maleName.test(v.name) && !/female/i.test(v.name))
        : english.find((v) => femaleName.test(v.name));
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "en-US";
    u.rate = 0.9;
    u.pitch = voice === "male" ? 0.7 : 1.15;
    if (pick) u.voice = pick;
    u.onend = () => resolve();
    u.onerror = () => resolve();
    window.speechSynthesis.speak(u);
  });
}

export default function EnglishChat() {
  const [lang, setLang] = useState<Lang>("en");
  const [showHelp, setShowHelp] = useState(true);
  const [level, setLevel] = useState<Level>("beginner");
  const [chats, setChats] = useState<Chat[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [topic, setTopic] = useState<string>("");
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [menuId, setMenuId] = useState<string | null>(null);
  const [sideOpen, setSideOpen] = useState(false);
  const [used, setUsed] = useState(0);
  const [listening, setListening] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const recRef = useRef<Recognition | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const voiceAbortRef = useRef<AbortController | null>(null);
  const playTokenRef = useRef(0);
  const endRef = useRef<HTMLDivElement | null>(null);
  const liveRef = useRef(false);
  const emptyRef = useRef(0);
  const lastReplyRef = useRef<string | null>(null);
  const sendRef = useRef<(raw: string) => Promise<void>>(async () => {});
  const [live, setLive] = useState(false);
  const [liveState, setLiveState] = useState<"listening" | "thinking" | "speaking">("listening");

  const user = useSessionUser(true);
  const { isPro } = usePlan();
  const T = TEXT[lang];
  const rtl = lang === "ar";

  useEffect(() => {
    const timer = window.setTimeout(() => {
    try {
      const raw = localStorage.getItem(CHATS_KEY);
      if (raw) {
        const parsed: unknown = JSON.parse(raw);
        if (Array.isArray(parsed)) setChats(parsed.filter(isChat));
      }
      const l = localStorage.getItem(LANG_KEY);
      if (l === "bn" || l === "en" || l === "ar") setLang(l);
      setShowHelp(localStorage.getItem(HELP_KEY) !== "off");
      const lv = localStorage.getItem(LEVEL_KEY);
      if (lv === "beginner" || lv === "intermediate" || lv === "advanced") setLevel(lv);
      const u = localStorage.getItem(USAGE_KEY);
      if (u) {
        const j = JSON.parse(u) as { day?: string; count?: number };
        if (j.day === dhakaDay()) setUsed(Number(j.count) || 0);
      }
    } catch {
      /* ignore broken saved data */
    }
    setLoaded(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(CHATS_KEY, JSON.stringify(chats.slice(0, MAX_CHATS)));
    } catch {
      /* storage full */
    }
  }, [chats, loaded]);

  useEffect(() => {
    if (!menuId) return;
    const close = () => setMenuId(null);
    document.addEventListener("click", close);
    return () => document.removeEventListener("click", close);
  }, [menuId]);

  useEffect(
    () => () => {
      liveRef.current = false;
      abortRef.current?.abort();
      recRef.current?.stop();
      playTokenRef.current += 1;
      voiceAbortRef.current?.abort();
      audioRef.current?.pause();
      if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    },
    [],
  );

  const active = useMemo(() => chats.find((c) => c.id === activeId) ?? null, [chats, activeId]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [active?.messages.length, loading]);

  const changeLang = (l: Lang) => {
    setLang(l);
    try {
      localStorage.setItem(LANG_KEY, l);
    } catch {
      /* ignore */
    }
  };

  const changeLevel = (lv: Level) => {
    setLevel(lv);
    try {
      localStorage.setItem(LEVEL_KEY, lv);
    } catch {
      /* ignore */
    }
  };

  const toggleHelp = () => {
    const next = !showHelp;
    setShowHelp(next);
    try {
      localStorage.setItem(HELP_KEY, next ? "on" : "off");
    } catch {
      /* ignore */
    }
  };

  const newChat = () => {
    setActiveId(null);
    setTopic("");
    setInput("");
    setError(null);
    setSideOpen(false);
  };

  const pickTopic = (id: TopicId) => {
    setTopic(id);
    setInput(TOPIC_STARTER[lang][id]);
  };

  const send = useCallback(
    async (raw: string) => {
      const content = raw.trim().slice(0, MAX_INPUT);
      if (!content || loading) return;
      setError(null);

      const userMsg: Msg = { id: uid(), role: "user", content };
      const existing = chats.find((c) => c.id === activeId) ?? null;
      const isNew = !existing;
      const nextChat: Chat = existing
        ? { ...existing, updated: Date.now(), messages: [...existing.messages, userMsg] }
        : {
            id: uid(),
            title: content.slice(0, 40),
            pinned: false,
            group: "",
            updated: Date.now(),
            topic,
            messages: [userMsg],
          };

      setChats((prev) => [nextChat, ...prev.filter((c) => c.id !== nextChat.id)]);
      setActiveId(nextChat.id);
      setInput("");
      setLoading(true);

      let history = nextChat.messages.slice(-MAX_HISTORY);
      while (history.length > 0 && history[0].role !== "user") history = history.slice(1);
      const payload = history.map((m) => ({
        role: m.role,
        content: m.role === "user" ? m.content.slice(0, MAX_INPUT) : m.content.slice(0, 3900),
      }));

      const controller = new AbortController();
      abortRef.current = controller;

      const rollback = (message: string) => {
        setError(message);
        setInput(content);
        setChats((prev) =>
          isNew
            ? prev.filter((c) => c.id !== nextChat.id)
            : prev.map((c) =>
                c.id === nextChat.id ? { ...c, messages: c.messages.filter((m) => m.id !== userMsg.id) } : c,
              ),
        );
        if (isNew) setActiveId(null);
      };

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-alimxl-license": getStoredLicenseCode() },
          body: JSON.stringify({ messages: payload, mode: "english", lang, level, topic: nextChat.topic }),
          signal: controller.signal,
        });
        const data: unknown = await res.json().catch(() => null);
        const rec = typeof data === "object" && data !== null ? (data as Record<string, unknown>) : {};
        if (!res.ok || typeof rec.reply !== "string" || !rec.reply) {
          rollback(typeof rec.error === "string" ? rec.error : T.errorGeneric);
          return;
        }
        const reply = rec.reply;
        lastReplyRef.current = reply;
        const botMsg: Msg = { id: uid(), role: "assistant", content: reply };
        setChats((prev) =>
          prev.map((c) => (c.id === nextChat.id ? { ...c, updated: Date.now(), messages: [...c.messages, botMsg] } : c)),
        );
        const count = used + 1;
        setUsed(count);
        try {
          localStorage.setItem(USAGE_KEY, JSON.stringify({ day: dhakaDay(), count }));
        } catch {
          /* ignore */
        }
      } catch (e) {
        if (e instanceof Error && e.name === "AbortError") return;
        rollback(T.errorGeneric);
      } finally {
        setLoading(false);
      }
    },
    [activeId, chats, lang, level, loading, topic, used, T.errorGeneric],
  );

  const toggleMic = () => {
    if (listening) {
      recRef.current?.stop();
      return;
    }
    const Ctor = getRecognition();
    if (!Ctor) {
      setError(T.micUnsupported);
      return;
    }
    const rec = new Ctor();
    rec.lang = SPEECH_LANG[lang];
    rec.interimResults = false;
    rec.continuous = false;
    rec.onresult = (event) => {
      const text = Array.from(event.results)
        .map((r) => r[0]?.transcript ?? "")
        .join(" ")
        .trim();
      if (text) setInput((prev) => (prev ? prev + " " : "") + text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recRef.current = rec;
    setError(null);
    setListening(true);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const stopVoice = () => {
    playTokenRef.current += 1;
    voiceAbortRef.current?.abort();
    voiceAbortRef.current = null;
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (typeof window !== "undefined" && window.speechSynthesis) window.speechSynthesis.cancel();
    setSpeakingId(null);
  };

  const toggleListen = async (id: string, p: Parsed) => {
    if (speakingId === id) {
      stopVoice();
      return;
    }
    stopVoice();
    const token = playTokenRef.current;
    const controller = new AbortController();
    voiceAbortRef.current = controller;
    setSpeakingId(id);

    const lines: { text: string; voice: VoiceKind }[] = [];
    if (p.ask) lines.push({ text: p.ask, voice: "male" });
    lines.push({ text: p.en, voice: "female" });

    const urls = await Promise.all(lines.map((l) => fetchVoiceClip(l.text, l.voice, controller.signal)));
    for (let i = 0; i < lines.length; i++) {
      if (playTokenRef.current !== token) {
        for (let j = i; j < urls.length; j++) {
          const u = urls[j];
          if (u) URL.revokeObjectURL(u);
        }
        return;
      }
      const url = urls[i];
      const ok = url ? await playClip(url, audioRef) : false;
      if (playTokenRef.current !== token) {
        for (let j = i + 1; j < urls.length; j++) {
          const u = urls[j];
          if (u) URL.revokeObjectURL(u);
        }
        return;
      }
      if (!ok) await speakBrowser(lines[i].text, lines[i].voice);
      if (i < lines.length - 1) await sleep(500);
    }
    if (playTokenRef.current === token) setSpeakingId(null);
  };

  // __LIVE_DONE__
  useEffect(() => {
    sendRef.current = send;
  });

  const speakLive = async (reply: string) => {
    const p = parseReply(reply);
    const text = (p ? p.en : reply).trim();
    if (!text) return;
    playTokenRef.current += 1;
    const token = playTokenRef.current;
    const controller = new AbortController();
    voiceAbortRef.current = controller;
    const url = await fetchVoiceClip(text, "female", controller.signal);
    if (playTokenRef.current !== token || !liveRef.current) {
      if (url) URL.revokeObjectURL(url);
      return;
    }
    const ok = url ? await playClip(url, audioRef) : false;
    if (playTokenRef.current !== token || !liveRef.current) return;
    if (!ok) await speakBrowser(text, "female");
  };

  const stopLive = () => {
    liveRef.current = false;
    setLive(false);
    recRef.current?.stop();
    stopVoice();
  };

  const liveTurn = async (heard: string) => {
    if (!liveRef.current) return;
    if (!heard) {
      emptyRef.current += 1;
      if (emptyRef.current >= 60) {
        setError(T.liveIdle);
        stopLive();
        return;
      }
      window.setTimeout(() => liveListen(), 500);
      return;
    }
    emptyRef.current = 0;
    setLiveState("thinking");
    lastReplyRef.current = null;
    await sendRef.current(heard);
    if (!liveRef.current) return;
    const reply = lastReplyRef.current;
    if (!reply) {
      setError((cur) => cur ?? T.errorGeneric);
      stopLive();
      return;
    }
    setLiveState("speaking");
    await speakLive(reply);
    if (!liveRef.current) return;
    await sleep(400);
    liveListen();
  };

  const liveListen = () => {
    if (!liveRef.current) return;
    const Ctor = getRecognition();
    if (!Ctor) {
      setError(T.micUnsupported);
      stopLive();
      return;
    }
    const rec = new Ctor();
    rec.lang = SPEECH_LANG[lang];
    rec.interimResults = false;
    rec.continuous = false;
    let heard = "";
    rec.onresult = (event) => {
      heard = Array.from(event.results)
        .map((r) => r[0]?.transcript ?? "")
        .join(" ")
        .trim();
    };
    let failure = "";
    rec.onerror = (event) => {
      failure = event.error ?? "";
    };
    rec.onend = () => {
      // __LIVE2_DONE__
      if (failure === "not-allowed" || failure === "service-not-allowed" || failure === "audio-capture") {
        if (liveRef.current) setError(T.liveDenied);
        stopLive();
        return;
      }
      void liveTurn(heard);
    };
    recRef.current = rec;
    setLiveState("listening");
    try {
      rec.start();
    } catch {
      stopLive();
    }
  };

  const startLive = () => {
    if (!getRecognition()) {
      setError(T.micUnsupported);
      return;
    }
    recRef.current?.stop();
    stopVoice();
    liveRef.current = true;
    emptyRef.current = 0;
    setError(null);
    setLive(true);
    window.setTimeout(() => liveListen(), 350);
  };

  const onMicClick = () => {
    if (live) {
      stopLive();
      return;
    }
    if (listening) {
      startLive();
      return;
    }
    toggleMic();
  };

  const liveStatus =
    liveState === "listening" ? T.liveListen : liveState === "thinking" ? T.liveThink : T.liveSpeak;

  const shareText = (p: Parsed): string =>
    [p.en, showHelp ? p.pron : "", showHelp ? p.meaning : ""].filter(Boolean).join("\n");

  const copyText = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((cur) => (cur === id ? null : cur)), 1800);
    } catch {
      setError(T.errorGeneric);
    }
  };

  const shareMessage = async (id: string, p: Parsed) => {
    const text = shareText(p);
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "ALIMXL Business English", text });
      } catch {
        /* user closed the share sheet */
      }
      return;
    }
    await copyText(id, text);
  };

  const togglePin = (id: string) => setChats((p) => p.map((c) => (c.id === id ? { ...c, pinned: !c.pinned } : c)));

  const renameChat = (c: Chat) => {
    const name = window.prompt(T.renamePrompt, c.title);
    if (name && name.trim()) setChats((p) => p.map((x) => (x.id === c.id ? { ...x, title: name.trim().slice(0, 60) } : x)));
  };

  const moveGroup = (c: Chat) => {
    const existingGroups = Array.from(new Set(chats.map((x) => x.group).filter(Boolean))).join(", ");
    const name = window.prompt(existingGroups ? `${T.groupPrompt}\n(${existingGroups})` : T.groupPrompt, c.group);
    if (name !== null) setChats((p) => p.map((x) => (x.id === c.id ? { ...x, group: name.trim().slice(0, 30) } : x)));
  };

  const deleteChat = (c: Chat) => {
    if (!window.confirm(T.delConfirm)) return;
    setChats((p) => p.filter((x) => x.id !== c.id));
    if (activeId === c.id) newChat();
  };

  const deleteAll = () => {
    if (!window.confirm(T.delAllConfirm)) return;
    setChats([]);
    newChat();
  };

  const q = search.trim().toLowerCase();
  const visible = chats
    .filter((c) => !q || c.title.toLowerCase().includes(q) || c.messages.some((m) => m.content.toLowerCase().includes(q)))
    .sort((a, b) => b.updated - a.updated);
  const pinned = visible.filter((c) => c.pinned);
  const rest = visible.filter((c) => !c.pinned);
  const groupNames = Array.from(new Set(rest.map((c) => c.group).filter(Boolean)));
  const ungrouped = rest.filter((c) => !c.group);

  const renderItem = (c: Chat) => (
    <li key={c.id} className="relative">
      <div
        className={`flex items-center gap-1 rounded-xl px-2 py-1.5 ${c.id === activeId ? "bg-white shadow-sm" : "hover:bg-white/60"}`}
      >
        <button
          type="button"
          onClick={() => {
            setActiveId(c.id);
            setTopic(c.topic);
            setError(null);
            setSideOpen(false);
          }}
          className="min-w-0 flex-1 truncate text-start text-sm"
          style={INK}
          title={c.title}
        >
          {c.pinned ? "📌 " : ""}
          {c.title}
        </button>
        <button
          type="button"
          aria-label={T.menu}
          onClick={(e) => {
            e.stopPropagation();
            setMenuId(menuId === c.id ? null : c.id);
          }}
          className="rounded-lg px-2 text-lg leading-none hover:bg-[#DCE8DF]"
          style={MUTED}
        >
          …
        </button>
      </div>
      {menuId === c.id ? (
        <div
          onClick={(e) => e.stopPropagation()}
          className="absolute end-1 top-9 z-50 w-48 rounded-2xl border border-[#CFE5D5] bg-white p-1.5 shadow-lg"
        >
          <button type="button" onClick={() => { togglePin(c.id); setMenuId(null); }} className="block w-full rounded-lg px-3 py-2 text-start text-sm hover:bg-[#F2FAF5]" style={INK}>
            {c.pinned ? T.unpin : T.pin}
          </button>
          <button type="button" onClick={() => { setMenuId(null); renameChat(c); }} className="block w-full rounded-lg px-3 py-2 text-start text-sm hover:bg-[#F2FAF5]" style={INK}>
            {T.rename}
          </button>
          <button type="button" onClick={() => { setMenuId(null); moveGroup(c); }} className="block w-full rounded-lg px-3 py-2 text-start text-sm hover:bg-[#F2FAF5]" style={INK}>
            {c.group ? T.removeGroup + " / " + T.moveGroup : T.moveGroup}
          </button>
          <div className="my-1 border-t border-[#E3F4E8]" />
          <button type="button" onClick={() => { setMenuId(null); deleteChat(c); }} className="block w-full rounded-lg px-3 py-2 text-start text-sm hover:bg-red-50" style={RED}>
            {T.del}
          </button>
        </div>
      ) : null}
    </li>
  );

  const renderAssistant = (m: Msg) => {
    const p = parseReply(m.content);
    if (!p) {
      return (
        <p className="whitespace-pre-wrap text-sm" style={INK}>
          {m.content}
        </p>
      );
    }
    return (
      <div className="space-y-2">
        {p.ask ? (
          <div className="rounded-xl border border-[#E3C45E] bg-[#FFF6D6] px-3 py-2">
            <p className="text-[10px] font-black uppercase tracking-wider" style={tone("#8A6500")}>
              👨 {T.question}
            </p>
            <p dir="ltr" className="text-start text-base font-semibold leading-snug" style={tone("#4A3600")}>
              {p.ask}
            </p>
          </div>
        ) : null}
        <div className="space-y-1.5 rounded-xl border border-[#BFE0C8] border-s-4 border-s-[#00842B] bg-[#EAF6EE] px-3 py-2">
          <div className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <p className="text-[10px] font-black uppercase tracking-wider" style={tone("#0A6B28")}>
                👩 {T.answer}
              </p>
              <p dir="ltr" className="text-start text-lg font-bold leading-snug" style={INK}>
                {p.en}
              </p>
            </div>
            <button
              type="button"
              onClick={() => void toggleListen(m.id, p)}
              className="shrink-0 rounded-full border border-[#9CCFAB] bg-white px-3 py-1 text-xs font-bold hover:bg-[#F2FAF5]"
              style={INK}
            >
              {speakingId === m.id ? `■ ${T.micStop}` : `🔊 ${T.listen}`}
            </button>
          </div>
          {showHelp && p.pron ? (
            <p className="text-sm" style={MUTED}>
              {p.pron}
            </p>
          ) : null}
          {showHelp && p.meaning ? (
            <p className="text-sm" style={MUTED}>
              {p.meaning}
            </p>
          ) : null}
        </div>
        {p.fixes.map((f, i) => (
          <div key={i} className="rounded-xl border border-[#F2B8B5] bg-[#FFF1F0] px-3 py-2 text-sm">
            <p className="text-xs font-bold" style={tone("#8A1C14")}>
              {T.correction}
            </p>
            {f.wrong ? (
              <p className="line-through" style={RED}>
                {f.wrong}
              </p>
            ) : null}
            {f.right ? (
              <p className="font-bold" style={tone("#0A6B28")}>
                {f.right}
              </p>
            ) : null}
            {f.why ? <p style={MUTED}>{f.why}</p> : null}
          </div>
        ))}
        <div className="flex gap-2 pt-1">
          <button
            type="button"
            onClick={() => void shareMessage(m.id, p)}
            className="rounded-full border border-[#BFDDC8] px-3 py-1 text-xs font-bold hover:bg-[#F2FAF5]"
            style={INK}
          >
            ↗ {T.share}
          </button>
          <button
            type="button"
            onClick={() => void copyText(m.id, shareText(p))}
            className="rounded-full border border-[#BFDDC8] px-3 py-1 text-xs font-bold hover:bg-[#F2FAF5]"
            style={INK}
          >
            {copiedId === m.id ? `✓ ${T.copied}` : `⧉ ${T.copy}`}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div dir={rtl ? "rtl" : "ltr"} className="flex h-screen overflow-hidden bg-[#FAF8F3]">
      <aside
        className={`${sideOpen ? "flex" : "hidden"} fixed inset-y-0 z-40 w-72 flex-col bg-[#EEF3EE] p-3 md:static md:flex`}
      >
        <Link href="/" className="mb-3 inline-block self-start rounded-full bg-[#0B2E17] px-4 py-1.5 text-sm font-bold" style={WHITE}>
          {rtl ? "→" : "←"} {T.home}
        </Link>
        <button type="button" onClick={newChat} className="mb-2 rounded-xl bg-[#00842B] px-3 py-2 text-start text-sm font-bold" style={WHITE}>
          + {T.newChat}
        </button>
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={T.search}
          dir="auto"
          className="mb-3 rounded-xl border border-[#CFE5D5] bg-white px-3 py-2 text-sm outline-none focus:border-[#00842B]"
          style={INK}
        />
        <div className="min-h-0 flex-1 overflow-y-auto">
          {visible.length === 0 ? (
            <p className="px-2 text-sm" style={MUTED}>
              {T.noChats}
            </p>
          ) : null}
          {pinned.length > 0 ? (
            <>
              <p className="mb-1 px-2 text-xs font-bold uppercase" style={MUTED}>
                {T.pinnedHeading}
              </p>
              <ul className="mb-3 space-y-0.5">{pinned.map(renderItem)}</ul>
            </>
          ) : null}
          {groupNames.map((g) => (
            <div key={g}>
              <p className="mb-1 px-2 text-xs font-bold" style={MUTED}>
                📁 {g}
              </p>
              <ul className="mb-3 space-y-0.5">{rest.filter((c) => c.group === g).map(renderItem)}</ul>
            </div>
          ))}
          {ungrouped.length > 0 ? (
            <>
              <p className="mb-1 px-2 text-xs font-bold uppercase" style={MUTED}>
                {T.chatsHeading}
              </p>
              <ul className="space-y-0.5">{ungrouped.map(renderItem)}</ul>
            </>
          ) : null}
        </div>
        <div className="mt-2 border-t border-[#D5E3D8] pt-2">
          {chats.length > 0 ? (
            <button type="button" onClick={deleteAll} className="mb-1 text-xs underline" style={RED}>
              {T.delAll}
            </button>
          ) : null}
          <p className="text-xs" style={MUTED}>
            {T.storageNote}
          </p>
          <div className="mt-2 flex items-center gap-2 rounded-xl border border-[#D9B44A] bg-white px-2 py-2">
            <span
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-sm font-black"
              style={{ background: "linear-gradient(135deg, #014E00, #B8860B)", color: "#FFFFFF", WebkitTextFillColor: "#FFFFFF" }}
            >
              {user ? (user.name || user.email).trim().charAt(0).toUpperCase() : "?"}
            </span>
            <div className="min-w-0 flex-1">
              {user ? (
                <>
                  <p className="text-[10px] font-bold uppercase" style={MUTED}>
                    {T.signedInAs}
                    {isPro ? " · VIP" : ""}
                  </p>
                  <p dir="ltr" className="truncate text-start text-xs font-bold" style={INK} title={user.email}>
                    {user.email}
                  </p>
                </>
              ) : user === null ? (
                <Link href="/login" className="text-sm font-bold underline" style={INK}>
                  {T.signIn}
                </Link>
              ) : (
                <p className="text-xs" style={MUTED}>
                  ...
                </p>
              )}
            </div>
          </div>
        </div>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col">
        <header
          className="flex flex-wrap items-center gap-2 border-b-2 border-[#D9B44A] px-3 py-2.5"
          style={{ background: "linear-gradient(110deg, #014E00 0%, #0B6B1E 55%, #B8860B 100%)" }}
        >
          <button
            type="button"
            aria-label={T.menu}
            onClick={() => setSideOpen((o) => !o)}
            className="rounded-lg border border-[#F8D150] px-3 py-1.5 text-sm md:hidden"
            style={GOLD}
          >
            ☰
          </button>
          {/* __MOBILE_DONE__ */}
          <span className="hidden h-9 w-9 items-center justify-center rounded-xl bg-[#F8D150] text-lg sm:flex">🎓</span>
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <h1 className="truncate text-base font-black leading-tight sm:text-lg" style={WHITE}>
              {T.title}
            </h1>
            {isPro ? (
              <span
                className="rounded-md px-2 py-0.5 text-xs font-black tracking-widest"
                style={{ background: "linear-gradient(135deg, #FFE27A 0%, #D9A400 100%)", color: "#3B2A00", WebkitTextFillColor: "#3B2A00" }}
              >
                VIP
              </span>
            ) : null}
          </div>
          <span className="whitespace-nowrap rounded-full bg-white/20 px-2 py-1 text-[11px] font-bold sm:px-3 sm:text-xs" style={WHITE}>
            {used} / {DAILY_LIMIT} {T.usage}
          </span>
          <div className="flex w-full items-center gap-2 sm:w-auto">
          <button
            type="button"
            onClick={toggleHelp}
            className={`shrink-0 whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold ${showHelp ? "border-[#F8D150] bg-white/25" : "border-white/40 bg-transparent"}`}
            style={WHITE}
          >
            {T.help}
          </button>
          <select
            aria-label={T.level}
            value={level}
            onChange={(e) => changeLevel(e.target.value as Level)}
            className="min-w-0 flex-1 rounded-lg border border-[#F8D150] bg-white px-2 py-1.5 text-xs sm:flex-none sm:text-sm"
            style={INK}
          >
            {LEVELS.map((lv) => (
              <option key={lv} value={lv}>
                {lv === "beginner" ? T.levelBeginner : lv === "intermediate" ? T.levelIntermediate : T.levelAdvanced}
              </option>
            ))}
          </select>
          <select
            aria-label={T.language}
            value={lang}
            onChange={(e) => changeLang(e.target.value as Lang)}
            className="min-w-0 flex-1 rounded-lg border border-[#F8D150] bg-white px-2 py-1.5 text-xs sm:flex-none sm:text-sm"
            style={INK}
          >
            {(["en", "bn", "ar"] as Lang[]).map((l) => (
              <option key={l} value={l}>
                {LANG_LABEL[l]}
              </option>
            ))}
          </select>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto px-3 py-4">
          <div className="mx-auto max-w-3xl">
            {!active ? (
              <div className="flex min-h-[50vh] flex-col items-center justify-center text-center">
                <h2 className="text-3xl font-black" style={INK}>
                  {T.greeting}
                </h2>
                <p className="mt-2 text-sm" style={MUTED}>
                  {T.subtitle}
                </p>
                <p className="mt-1 text-sm" style={MUTED}>
                  {T.greetingSub}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-1.5">
                  {ENGLISH_TOPIC_IDS.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => pickTopic(id)}
                      className={`whitespace-nowrap rounded-full border px-3 py-1 text-xs font-semibold leading-5 ${topic === id ? "border-[#00842B] bg-[#00842B]" : "border-[#BFDDC8] bg-white hover:bg-[#F2FAF5]"}`}
                      style={topic === id ? WHITE : INK}
                    >
                      {TOPIC_NAME[lang][id]}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <ul className="space-y-4">
                {active.messages.map((m) => (
                  <li key={m.id} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                    {m.role === "user" ? (
                      <p dir="auto" className="max-w-[85%] whitespace-pre-wrap rounded-2xl border border-[#E3C45E] bg-[#FFF3C4] px-4 py-2 text-sm font-semibold" style={tone("#3B2A00")}>
                        {m.content}
                      </p>
                    ) : (
                      <div className="w-full max-w-[92%] rounded-2xl border border-[#CFE5D5] bg-white px-4 py-3">
                        {renderAssistant(m)}
                      </div>
                    )}
                  </li>
                ))}
                {loading ? (
                  <li className="text-sm" style={MUTED}>
                    {T.thinking}
                  </li>
                ) : null}
              </ul>
            )}
            <div ref={endRef} />
          </div>
        </div>

        <div className="border-t border-[#E3EBE5] bg-[#FAF8F3] px-3 py-3">
          <div className="mx-auto max-w-3xl">
            {error ? (
              <p className="mb-2 rounded-xl bg-red-50 px-3 py-2 text-sm" style={RED}>
                {error}
              </p>
            ) : null}
            <div className="flex flex-wrap items-end gap-2 rounded-2xl border border-[#BFDDC8] bg-white p-2 sm:flex-nowrap">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value.slice(0, MAX_INPUT))}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
                rows={2}
                dir="auto"
                placeholder={T.placeholder}
                className="max-h-40 min-h-[44px] w-full flex-1 basis-full resize-none bg-transparent px-2 py-1 text-sm outline-none sm:basis-0"
                style={INK}
              />
              <button
                type="button"
                onClick={onMicClick}
                aria-label={live || listening ? T.micStop : T.mic}
                title={T.liveTip}
                className={`min-h-[44px] shrink-0 rounded-full px-3 py-2 text-sm font-bold ${live ? "animate-pulse bg-[#00842B]" : listening ? "bg-red-600" : "bg-[#E3F4E8]"}`}
                style={live || listening ? WHITE : INK}
              >
                {live ? (liveState === "listening" ? "🎙 LIVE" : liveState === "thinking" ? "… LIVE" : "🔊 LIVE") : listening ? "■" : "🎤"}
              </button>
              <button
                type="button"
                disabled={loading || !input.trim()}
                onClick={() => void send(input)}
                className="min-h-[44px] flex-1 rounded-full bg-[#00842B] px-4 py-2 text-sm font-bold disabled:opacity-50 sm:flex-none"
                style={WHITE}
              >
                {T.send}
              </button>
            </div>
            {live ? (
              <p className="mt-2 text-center text-sm font-bold" style={INK}>
                {liveStatus}
              </p>
            ) : null}
            <p className="mt-2 text-center text-xs" style={MUTED}>
              {T.disclaimer}
            </p>
          </div>
        </div>
      </main>
    </div>
  );
}
