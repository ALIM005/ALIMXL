"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, Mic, Square, Volume2 } from "lucide-react";

type Mode = "idle" | "recording" | "listening" | "thinking" | "speaking";

type Props = {
  onTranscript: (text: string) => void;
  onAsk: (text: string) => Promise<string | null>;
  onNotice?: (message: string) => void;
  lang?: string;
  disabled?: boolean;
  variant?: "default" | "orb";
  onSecond?: () => void;
};

const DOUBLE_CLICK_MS = 250;

function getRecognitionCtor(): any {
  if (typeof window === "undefined") return null;
  const w = window as any;
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function speakText(text: string, lang: string, done: () => void): boolean {
  const synth = typeof window !== "undefined" ? window.speechSynthesis : null;
  if (!synth) {
    done();
    return false;
  }
  synth.cancel();
  const clean = text.replace(/[*_`#>|]/g, " ").replace(/\s+/g, " ").trim();
  const parts = clean.match(/[^।.!?\n]+[।.!?]*/g) ?? [clean];
  const voices = synth.getVoices();
  const base = lang.split("-")[0];
  const voice =
    voices.find((v) => v.lang === lang) ||
    voices.find((v) => v.lang.startsWith(base));
  let index = 0;
  const next = () => {
    if (index >= parts.length) {
      done();
      return;
    }
    const part = parts[index++].trim();
    if (!part) {
      next();
      return;
    }
    const u = new SpeechSynthesisUtterance(part);
    u.lang = lang;
    if (voice) u.voice = voice;
    u.onend = next;
    u.onerror = next;
    synth.speak(u);
  };
  next();
  return voices.length === 0 || !!voice;
}

let geminiAudio: HTMLAudioElement | null = null;
let geminiAbort: AbortController | null = null;
let ttsDisabled = false;

function stopGeminiAudio() {
  geminiAbort?.abort();
  geminiAbort = null;
  if (geminiAudio) {
    try {
      geminiAudio.pause();
    } catch {}
    geminiAudio = null;
  }
}

function splitForTts(text: string): string[] {
  const clean = text.replace(/[*_`#>|]/g, " ").replace(/\s+/g, " ").trim();
  const sentences = clean.match(/[^।.!?\n]+[।.!?]*/g) ?? [clean];
  const chunks: string[] = [];
  let cur = "";
  for (const sentence of sentences) {
    const t = sentence.trim();
    if (!t) continue;
    if (cur && cur.length + t.length + 1 > 300) {
      chunks.push(cur);
      cur = t;
    } else {
      cur = cur ? cur + " " + t : t;
    }
  }
  if (cur) chunks.push(cur);
  return chunks.flatMap((c) => (c.length <= 550 ? [c] : c.match(/.{1,550}/g) ?? [c]));
}

async function fetchVoiceChunk(text: string, signal: AbortSignal): Promise<string | null> {
  try {
    const res = await fetch("/api/ai/tts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text }),
      signal,
      cache: "no-store",
    });
    if (res.status === 503 || res.status === 404) ttsDisabled = true;
    if (!res.ok) return null;
    const blob = await res.blob();
    if (!blob.size) return null;
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}

function playUrl(url: string): Promise<boolean> {
  return new Promise((resolve) => {
    const audio = new Audio(url);
    geminiAudio = audio;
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

async function speakGemini(
  text: string,
  lang: string,
  isCurrent: () => boolean,
  done: () => void
): Promise<boolean> {
  if (ttsDisabled) return speakText(text, lang, done);
  const chunks = splitForTts(text);
  if (chunks.length === 0) return speakText(text, lang, done);
  stopGeminiAudio();
  const controller = new AbortController();
  geminiAbort = controller;
  let pending = fetchVoiceChunk(chunks[0], controller.signal);
  for (let i = 0; i < chunks.length; i++) {
    const url = await pending;
    if (!isCurrent()) {
      if (url) URL.revokeObjectURL(url);
      return true;
    }
    if (!url) return speakText(chunks.slice(i).join(" "), lang, done);
    pending =
      i + 1 < chunks.length
        ? fetchVoiceChunk(chunks[i + 1], controller.signal)
        : Promise.resolve(null);
    const played = await playUrl(url);
    if (!isCurrent()) return true;
    if (!played) return speakText(chunks.slice(i).join(" "), lang, done);
  }
  done();
  return true;
}

export default function VoiceButton({
  onTranscript,
  onAsk,
  onNotice,
  lang = "bn-BD",
  disabled = false,
  variant = "default",
  onSecond,
}: Props) {
  const [mode, setMode] = useState<Mode>("idle");
  const modeRef = useRef<Mode>("idle");
  const runRef = useRef(0);
  const recRef = useRef<any>(null);
  const stopRecRef = useRef<(() => void) | null>(null);
  const clickTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const cb = useRef({ onTranscript, onAsk, onNotice, onSecond });

  useEffect(() => {
    cb.current = { onTranscript, onAsk, onNotice, onSecond };
  });

  const update = useCallback((m: Mode) => {
    modeRef.current = m;
    setMode(m);
  }, []);

  const notice = useCallback((message: string) => {
    cb.current.onNotice?.(message);
  }, []);

  const explain = useCallback(
    (code: string) => {
      if (code === "not-allowed" || code === "service-not-allowed")
        notice("মাইক্রোফোনের অনুমতি দিন।");
      else if (code === "network")
        notice("ভয়েস সার্ভিসে সংযোগ হয়নি। ইন্টারনেট দেখুন।");
      else if (code === "language-not-supported")
        notice("এই ব্রাউজারে বাংলা ভয়েস সাপোর্ট নেই।");
      else notice("ভয়েস ত্রুটি: " + code);
    },
    [notice]
  );

  const stopAll = useCallback(() => {
    runRef.current += 1;
    if (clickTimer.current) {
      clearTimeout(clickTimer.current);
      clickTimer.current = null;
    }
    try {
      recRef.current?.abort();
    } catch {}
    recRef.current = null;
    stopRecRef.current = null;
    stopGeminiAudio();
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    update("idle");
  }, [update]);

  const startRecording = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      notice("এই ব্রাউজারে ভয়েস ইনপুট সাপোর্ট নেই। Chrome বা Edge ব্যবহার করুন।");
      return;
    }
    const run = ++runRef.current;
    const rec = new Ctor();
    rec.lang = lang;
    rec.continuous = true;
    rec.interimResults = false;
    let finalText = "";
    let stopping = false;
    rec.onresult = (e: any) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) finalText += e.results[i][0].transcript + " ";
      }
    };
    rec.onerror = (e: any) => {
      if (e.error === "no-speech" || e.error === "aborted") return;
      stopping = true;
      explain(e.error);
    };
    rec.onend = () => {
      if (run !== runRef.current) return;
      if (!stopping && modeRef.current === "recording") {
        try {
          rec.start();
          return;
        } catch {}
      }
      recRef.current = null;
      stopRecRef.current = null;
      update("idle");
      const text = finalText.trim();
      if (text) cb.current.onTranscript(text);
    };
    recRef.current = rec;
    stopRecRef.current = () => {
      stopping = true;
      try {
        rec.stop();
      } catch {}
    };
    try {
      rec.start();
      update("recording");
    } catch {
      stopAll();
    }
  }, [lang, explain, notice, stopAll, update]);

  const startLive = useCallback(() => {
    const Ctor = getRecognitionCtor();
    if (!Ctor) {
      notice("এই ব্রাউজারে ভয়েস ইনপুট সাপোর্ট নেই। Chrome বা Edge ব্যবহার করুন।");
      return;
    }
    const run = ++runRef.current;
    const loop = () => {
      if (run !== runRef.current) return;
      update("listening");
      const rec = new Ctor();
      rec.lang = lang;
      rec.continuous = false;
      rec.interimResults = false;
      let heard = "";
      rec.onresult = (e: any) => {
        heard = Array.from(e.results)
          .map((r: any) => r[0].transcript)
          .join(" ");
      };
      rec.onerror = (e: any) => {
        if (e.error === "no-speech" || e.error === "aborted") return;
        explain(e.error);
        stopAll();
      };
      rec.onend = async () => {
        if (run !== runRef.current) return;
        const text = heard.trim();
        if (!text) {
          loop();
          return;
        }
        update("thinking");
        let reply: string | null = null;
        try {
          reply = await cb.current.onAsk(text);
        } catch {
          reply = null;
        }
        if (run !== runRef.current) return;
        if (!reply) {
          notice("উত্তর পাওয়া যায়নি।");
          stopAll();
          return;
        }
        update("speaking");
        const ok = await speakGemini(
          reply,
          lang,
          () => run === runRef.current,
          () => {
            if (run === runRef.current) loop();
          }
        );
        if (!ok) notice("এই ডিভাইসে বাংলা কণ্ঠ পাওয়া যায়নি।");
      };
      recRef.current = rec;
      try {
        rec.start();
      } catch {
        stopAll();
      }
    };
    loop();
  }, [lang, explain, notice, stopAll, update]);

  useEffect(() => () => stopAll(), [stopAll]);

  const handleClick = () => {
    if (disabled) return;
    if (variant === "orb") {
      if (modeRef.current === "idle") {
        startLive();
        return;
      }
      stopAll();
      cb.current.onSecond?.();
      return;
    }
    if (modeRef.current === "recording") {
      stopRecRef.current?.();
      return;
    }
    if (modeRef.current !== "idle") {
      stopAll();
      return;
    }
    if (clickTimer.current) {
      clearTimeout(clickTimer.current);
      clickTimer.current = null;
      startLive();
      return;
    }
    clickTimer.current = setTimeout(() => {
      clickTimer.current = null;
      startRecording();
    }, DOUBLE_CLICK_MS);
  };

  const label: Record<Mode, string> = {
    idle: "একবার ক্লিক: রেকর্ডিং • ডাবল ক্লিক: লাইভ কথোপকথন",
    recording: "রেকর্ডিং চলছে — বন্ধ করতে ক্লিক করুন",
    listening: "শুনছি... বন্ধ করতে ক্লিক করুন",
    thinking: "উত্তর তৈরি হচ্ছে... বন্ধ করতে ক্লিক করুন",
    speaking: "বলছি... বন্ধ করতে ক্লিক করুন",
  };

  const tone =
    mode === "recording"
      ? "bg-red-500 text-white animate-pulse"
      : mode === "idle"
        ? "bg-white text-purple-700 hover:bg-purple-50"
        : "bg-purple-600 text-white";

  if (variant === "orb") {
    const orbLabel = mode === "idle" ? "ALIMXL AI: ক্লিক করে ভয়েসে কথা বলুন" : "আবার ক্লিক করলে ALIMXL AI পেজ খুলবে";
    const orbTone =
      mode === "idle"
        ? "bg-[#FFD21F] text-[#0B2E17] hover:brightness-105"
        : mode === "listening"
          ? "bg-[#FFD21F] text-[#0B2E17] ring-4 ring-white/50 animate-pulse"
          : mode === "thinking"
            ? "bg-white text-[#0B2E17]"
            : "bg-white text-[#00682A] ring-4 ring-[#FFD21F]/70 animate-pulse";
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled}
        aria-label={orbLabel}
        aria-pressed={mode !== "idle"}
        title={orbLabel}
        data-mode={mode}
        style={{ touchAction: "manipulation" }}
        className={"flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white/70 shadow-md transition " + orbTone}
      >
        {mode === "thinking" ? <Loader2 size={16} className="animate-spin" /> : mode === "speaking" ? <Volume2 size={16} /> : <Mic size={16} />}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled}
      aria-label={label[mode]}
      aria-pressed={mode !== "idle"}
      title={label[mode]}
      style={{ touchAction: "manipulation" }}
      className={"flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-purple-300 transition-colors disabled:opacity-40 " + tone}
    >
      {mode === "recording" ? (
        <Square size={14} />
      ) : mode === "thinking" ? (
        <Loader2 size={16} className="animate-spin" />
      ) : mode === "speaking" ? (
        <Volume2 size={16} />
      ) : (
        <Mic size={16} />
      )}
    </button>
  );
}
