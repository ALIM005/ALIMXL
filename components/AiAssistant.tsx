"use client";

import { getStoredLicenseCode } from "../lib/license";
import { useCallback, useEffect, useRef, useState } from "react";
import * as Icons from "lucide-react";
import ProGate from "./ProGate";
import VoiceButton from "./VoiceButton";

type ChatRole = "user" | "assistant";

interface ChatMessage {
  role: ChatRole;
  content: string;
}

const MAX_INPUT = 1000;
const MAX_HISTORY = 12;
const INK = { color: "#201F1E", WebkitTextFillColor: "#201F1E" } as const;
const WHITE = { color: "#FFFFFF", WebkitTextFillColor: "#FFFFFF" } as const;

const SUGGESTIONS = [
  "ALIMXL সম্পর্কে বলুন",
  "এই সফটওয়্যার কে তৈরি করেছে?",
  "সাপোর্টের সঙ্গে কীভাবে যোগাযোগ করব?",
];

export default function AiAssistant() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);
  const lastReplyRef = useRef<string | null>(null);

  const closePanel = useCallback(() => {
    abortRef.current?.abort();
    setOpen(false);
  }, []);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages, loading, open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") closePanel();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, closePanel]);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim().slice(0, MAX_INPUT);
      if (!content || loading) return;

      const previous = messages;
      const next: ChatMessage[] = [...previous, { role: "user", content }];
      setMessages(next);
      setInput("");
      setError(null);
      setLoading(true);

      const controller = new AbortController();
      abortRef.current = controller;

      const fail = (message: string) => {
        setError(message);
        setMessages(previous);
        setInput(content);
      };

      try {
        const res = await fetch("/api/ai/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-alimxl-license": getStoredLicenseCode() },
          body: JSON.stringify({ messages: next.slice(-MAX_HISTORY) }),
          signal: controller.signal,
        });
        const data: unknown = await res.json().catch(() => null);
        const rec =
          typeof data === "object" && data !== null
            ? (data as Record<string, unknown>)
            : {};

        if (!res.ok) {
          fail(
            typeof rec.error === "string"
              ? rec.error
              : "AI উত্তর দিতে পারেনি। আবার চেষ্টা করুন।",
          );
          return;
        }

        if (typeof rec.reply !== "string" || !rec.reply) {
          fail("AI থেকে খালি উত্তর এসেছে। আবার চেষ্টা করুন।");
          return;
        }

        const reply = rec.reply;
        lastReplyRef.current = reply;
        setMessages((prev) => [...prev, { role: "assistant", content: reply }]);
      } catch (e) {
        if (e instanceof DOMException && e.name === "AbortError") return;
        fail("নেটওয়ার্ক সমস্যা। ইন্টারনেট সংযোগ দেখে আবার চেষ্টা করুন।");
      } finally {
        if (abortRef.current === controller) abortRef.current = null;
        setLoading(false);
      }
    },
    [messages, loading],
  );

  const askForVoice = async (text: string): Promise<string | null> => {
    lastReplyRef.current = null;
    await send(text);
    return lastReplyRef.current;
  };

  return (
    <>
      <ProGate featureId="ai-assistant">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-haspopup="dialog"
          aria-expanded={open}
          title="AI সহকারী"
          className="flex h-7 items-center gap-1.5 rounded-md bg-[#6B21A8] px-3 text-xs font-bold shadow-sm transition-colors hover:bg-[#581C87] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          style={WHITE}
        >
          <Icons.Sparkles size={14} aria-hidden="true" />
          AI
        </button>
      </ProGate>

      {open && (
        <div
          role="dialog"
          aria-label="AI সহকারী"
          className="fixed bottom-4 right-4 top-16 z-[70] flex w-[min(420px,calc(100vw-2rem))] flex-col overflow-hidden rounded-xl border border-[#C8C6C4] bg-white shadow-2xl"
          style={INK}
        >
          <div className="flex items-center justify-between bg-[#6B21A8] px-4 py-2" style={WHITE}>
            <div className="flex items-center gap-2 text-sm font-bold">
              <Icons.Sparkles size={16} aria-hidden="true" />
              ALIMXL AI সহকারী
            </div>
            <button
              type="button"
              onClick={closePanel}
              aria-label="AI প্যানেল বন্ধ করুন"
              className="rounded p-1 hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              style={WHITE}
            >
              <Icons.X size={16} aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto px-3 py-3 text-sm" style={INK}>
            {messages.length === 0 && (
              <div className="space-y-2">
                <p>
                  নমস্কার! আমি ALIMXL সম্পর্কে প্রশ্নের উত্তর দিতে পারি। বাংলা বা ইংরেজিতে লিখুন।
                </p>
                <div className="flex flex-wrap gap-2">
                  {SUGGESTIONS.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => void send(s)}
                      className="rounded-full border border-[#C8C6C4] px-3 py-1 text-xs hover:bg-[#F3F2F1]"
                      style={INK}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((m, i) => (
              <div key={i} className={m.role === "user" ? "flex justify-end" : "flex justify-start"}>
                <div
                  className={
                    m.role === "user"
                      ? "max-w-[85%] whitespace-pre-wrap rounded-lg bg-[#6B21A8] px-3 py-2"
                      : "max-w-[85%] whitespace-pre-wrap rounded-lg bg-[#F3F2F1] px-3 py-2"
                  }
                  style={m.role === "user" ? WHITE : INK}
                >
                  {m.content}
                </div>
              </div>
            ))}

            {loading && (
              <div className="flex justify-start">
                <div className="rounded-lg bg-[#F3F2F1] px-3 py-2 text-xs" style={INK}>
                  ভাবছি...
                </div>
              </div>
            )}

            {error && (
              <div role="alert" className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs" style={{ color: "#B91C1C", WebkitTextFillColor: "#B91C1C" }}>
                {error}
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div className="border-t border-[#E1DFDD] p-2" style={INK}>
            <div className="flex items-end gap-2">
              <div className="relative flex-1">
                <textarea
                ref={inputRef}
                value={input}
                rows={2}
                maxLength={MAX_INPUT}
                placeholder="আপনার প্রশ্ন লিখুন..."
                aria-label="AI-কে প্রশ্ন লিখুন"
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void send(input);
                  }
                }}
                className="min-h-[44px] w-full resize-none rounded-md border border-[#C8C6C4] bg-white pl-2 pr-11 py-1 text-sm outline-none focus:border-[#6B21A8]"
                style={INK}
              />
                <div className="absolute bottom-1.5 right-1.5">
                  <VoiceButton
                    onTranscript={(t) => setInput((prev) => ((prev ? prev + " " : "") + t).slice(0, MAX_INPUT))}
                    onAsk={askForVoice}
                    onNotice={(msg) => setError(msg)}
                  />
                </div>
              </div>
              <button
                type="button"
                onClick={() => void send(input)}
                disabled={loading || !input.trim()}
                aria-label="পাঠান"
                className="flex h-9 w-9 items-center justify-center rounded-md bg-[#6B21A8] disabled:opacity-50"
                style={WHITE}
              >
                <Icons.Send size={16} aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-[11px]" style={{ color: "#605E5C", WebkitTextFillColor: "#605E5C" }}>
              AI ভুল করতে পারে। গুরুত্বপূর্ণ তথ্য যাচাই করুন। আপনার শিটের ডেটা AI-কে পাঠানো হয় না।
            </p>
          </div>
        </div>
      )}
    </>
  );
}
