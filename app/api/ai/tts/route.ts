import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";

import { readSession } from "../../../../lib/auth-session";
import { verifyLicense } from "../../../../lib/license-core.mjs";
import { LICENSE_PUBLIC_KEY_JWK } from "../../../../lib/license-public-key";

export const maxDuration = 30;

const MAX_BODY_BYTES = 8 * 1024;
const MAX_TEXT_CHARS = 600;
const BURST_PER_MINUTE = 20;
const DAILY_LIMIT = 300;
const PROVIDER_TIMEOUT_MS = 20_000;
const DEFAULT_MODEL = "gemini-3.8-flash-lite-tts";
const DEFAULT_VOICE = "Kore";
const NAME_PATTERN = /^[A-Za-z0-9._-]{1,80}$/;
const STYLE = "warm, natural and friendly";

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function json(requestId: string, body: Record<string, unknown>, status = 200) {
  return NextResponse.json(
    { ...body, requestId },
    {
      status,
      headers: {
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "X-Request-Id": requestId,
      },
    },
  );
}

function fail(requestId: string, status: number, code: string, error: string) {
  return json(requestId, { error, code }, status);
}

function allowedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;

  let originUrl: URL;
  try {
    originUrl = new URL(origin);
  } catch {
    return false;
  }

  const configured = process.env.APP_ORIGIN?.trim();
  if (configured) {
    try {
      if (new URL(configured).origin === originUrl.origin) return true;
    } catch {
      // ignore invalid APP_ORIGIN
    }
  }

  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  return host !== null && originUrl.host === host;
}

async function canUseAssistant(request: Request, sessionEmail: string | null): Promise<boolean> {
  const code = request.headers.get("x-alimxl-license")?.replace(/\s+/g, "") ?? "";
  if (!code || code.length > 2000 || !LICENSE_PUBLIC_KEY_JWK) return false;
  const result = await verifyLicense(code, LICENSE_PUBLIC_KEY_JWK, Date.now());
  if (result.status !== "valid" || !result.payload) return false;
  if (sessionEmail && result.payload.email.trim().toLowerCase() !== sessionEmail.trim().toLowerCase()) {
    return false;
  }
  return true;
}

const usage = new Map<string, { day: string; count: number; recent: number[] }>();

function checkLimit(userId: string): "ok" | "burst" | "daily" {
  const now = Date.now();
  const day = new Date(now + 6 * 3600 * 1000).toISOString().slice(0, 10);
  if (usage.size > 5000) {
    for (const [key, value] of usage) {
      if (value.day !== day) usage.delete(key);
    }
  }
  let entry = usage.get(userId);
  if (!entry || entry.day !== day) {
    entry = { day, count: 0, recent: [] };
    usage.set(userId, entry);
  }
  entry.recent = entry.recent.filter((t) => now - t < 60_000);
  if (entry.recent.length >= BURST_PER_MINUTE) return "burst";
  if (entry.count >= DAILY_LIMIT) return "daily";
  entry.recent.push(now);
  entry.count += 1;
  return "ok";
}

function readAudio(data: unknown): string | null {
  if (!isRecord(data) || !Array.isArray(data.steps)) return null;
  let found: string | null = null;
  for (const step of data.steps as unknown[]) {
    if (!isRecord(step) || !Array.isArray(step.content)) continue;
    for (const part of step.content as unknown[]) {
      if (isRecord(part) && part.type === "audio" && typeof part.data === "string") {
        found = part.data;
      }
    }
  }
  return found;
}

export async function POST(request: Request) {
  const requestId = randomUUID();
  try {
    if (process.env.AI_TTS?.trim().toLowerCase() !== "on") {
      return fail(requestId, 503, "TTS_DISABLED", "AI কণ্ঠ চালু নেই।");
    }
    if (process.env.AI_ENABLED?.trim().toLowerCase() === "false") {
      return fail(requestId, 503, "AI_DISABLED", "AI সহকারী সাময়িকভাবে বন্ধ আছে।");
    }
    if (!allowedOrigin(request)) {
      return fail(requestId, 403, "ORIGIN_NOT_ALLOWED", "এই ওয়েবসাইট থেকে অনুরোধ অনুমোদিত নয়।");
    }
    const session = await readSession();
    if (!session) {
      return fail(requestId, 401, "LOGIN_REQUIRED", "আগে লগইন করুন।");
    }
    const rawEmail = (session as { email?: unknown }).email;
    const sessionEmail = typeof rawEmail === "string" ? rawEmail : null;
    if (!(await canUseAssistant(request, sessionEmail))) {
      return fail(requestId, 403, "PRO_REQUIRED", "AI সহকারী Pro সংস্করণের ফিচার।");
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();
    const model = process.env.AI_TTS_MODEL?.trim() || DEFAULT_MODEL;
    const voice = process.env.AI_TTS_VOICE?.trim() || DEFAULT_VOICE;
    if (!apiKey || !NAME_PATTERN.test(model) || !NAME_PATTERN.test(voice)) {
      return fail(requestId, 503, "TTS_NOT_CONFIGURED", "কণ্ঠের সেটআপ সম্পূর্ণ নয়।");
    }

    const lengthHeader = request.headers.get("content-length");
    if (lengthHeader !== null && Number(lengthHeader) > MAX_BODY_BYTES) {
      return fail(requestId, 413, "REQUEST_TOO_LARGE", "লেখা অনেক বড়।");
    }
    const raw = await request.text();
    if (raw.length > MAX_BODY_BYTES) {
      return fail(requestId, 413, "REQUEST_TOO_LARGE", "লেখা অনেক বড়।");
    }
    let body: unknown;
    try {
      body = JSON.parse(raw);
    } catch {
      return fail(requestId, 400, "BAD_JSON", "অনুরোধ সঠিক নয়।");
    }
    const text = isRecord(body) && typeof body.text === "string" ? body.text.trim() : "";
    const maleVoice = process.env.AI_TTS_VOICE_MALE?.trim() || "Puck";
    const voiceName = isRecord(body) && body.voice === "male" && NAME_PATTERN.test(maleVoice) ? maleVoice : voice;
    if (!text || text.length > MAX_TEXT_CHARS) {
      return fail(requestId, 400, "BAD_TEXT", "লেখা ফাঁকা বা অনেক বড়।");
    }

    const limit = checkLimit(sessionEmail ?? "anonymous");
    if (limit !== "ok") {
      return fail(requestId, 429, "RATE_LIMITED", "অনেক বেশি অনুরোধ, একটু পরে চেষ্টা করুন।");
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), PROVIDER_TIMEOUT_MS);
    let providerResponse: Response;
    try {
      providerResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": apiKey },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          input: [
            {
              type: "user_input",
              content: [
                {
                  type: "text",
                  text,
                  annotations: [{ type: "speech_metadata", style: STYLE }],
                },
              ],
            },
          ],
          response_format: { type: "audio" },
          generation_config: { speech_config: [{ voice: voiceName }] },
        }),
      });
    } catch {
      return fail(requestId, 504, "TTS_TIMEOUT", "কণ্ঠ তৈরিতে সময় বেশি লেগেছে।");
    } finally {
      clearTimeout(timer);
    }

    if (!providerResponse.ok) {
      return fail(requestId, 502, "TTS_PROVIDER_ERROR", "কণ্ঠ তৈরি করা যায়নি।");
    }
    const data: unknown = await providerResponse.json().catch(() => null);
    const audio = readAudio(data);
    if (!audio) {
      return fail(requestId, 502, "TTS_EMPTY", "কণ্ঠ তৈরি করা যায়নি।");
    }
    return new Response(new Uint8Array(Buffer.from(audio, "base64")), {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
        "X-Request-Id": requestId,
      },
    });
  } catch {
    return fail(requestId, 500, "TTS_ERROR", "কণ্ঠে সমস্যা হয়েছে।");
  }
}
