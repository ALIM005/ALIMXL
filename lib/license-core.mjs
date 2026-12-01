// Offline license verification (ECDSA P-256 / SHA-256, WebCrypto).
// Code format: ALX1.<payload base64url JSON>.<signature base64url (raw r||s)>
// Only the PUBLIC key is ever inside the app. The private key stays on the company server.

export const LICENSE_PREFIX = "ALX1";
const MAX_CODE_LENGTH = 2048;
const ALGORITHM = { name: "ECDSA", namedCurve: "P-256" };
const VERIFY_ALGORITHM = { name: "ECDSA", hash: "SHA-256" };

export function base64UrlToBytes(text) {
  if (typeof text !== "string" || !/^[A-Za-z0-9_-]*$/.test(text)) {
    throw new Error("Invalid base64url text.");
  }
  const padded = text.replace(/-/g, "+").replace(/_/g, "/") + "=".repeat((4 - (text.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

export function bytesToBase64Url(bytes) {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function parseLicenseCode(code) {
  if (typeof code !== "string") return null;
  const clean = code.replace(/\s+/g, "");
  if (!clean || clean.length > MAX_CODE_LENGTH) return null;
  const parts = clean.split(".");
  if (parts.length !== 3 || parts[0] !== LICENSE_PREFIX) return null;
  try {
    const payloadBytes = base64UrlToBytes(parts[1]);
    const signature = base64UrlToBytes(parts[2]);
    // Only the canonical spelling is accepted, so one license has exactly one valid text form.
    if (bytesToBase64Url(payloadBytes) !== parts[1] || bytesToBase64Url(signature) !== parts[2]) return null;
    if (signature.length !== 64) return null;
    const payload = JSON.parse(new TextDecoder().decode(payloadBytes));
    if (!payload || typeof payload !== "object" || Array.isArray(payload)) return null;
    return { clean, payloadPart: parts[1], signature, payload };
  } catch {
    return null;
  }
}

function validPayload(p) {
  return (
    p.v === 1 &&
    p.plan === "pro" &&
    typeof p.email === "string" && p.email.length > 0 && p.email.length <= 254 &&
    typeof p.id === "string" && p.id.length > 0 && p.id.length <= 64 &&
    Number.isFinite(p.iat) && Number.isFinite(p.exp) && p.exp > p.iat &&
    (p.trial === undefined || typeof p.trial === "boolean")
  );
}

/**
 * @returns {Promise<{status:"valid"|"expired"|"invalid"|"not-configured", payload?:object, expiresAt?:number, daysLeft?:number, trial?:boolean}>}
 * nowMs must already be the "effective" time (the caller guards against clock roll-back).
 */
export async function verifyLicense(code, publicKeyJwk, nowMs) {
  if (!publicKeyJwk) return { status: "not-configured" };
  const parsed = parseLicenseCode(code);
  if (!parsed || !validPayload(parsed.payload)) return { status: "invalid" };

  let ok = false;
  try {
    const key = await crypto.subtle.importKey("jwk", publicKeyJwk, ALGORITHM, false, ["verify"]);
    const message = new TextEncoder().encode(`${LICENSE_PREFIX}.${parsed.payloadPart}`);
    ok = await crypto.subtle.verify(VERIFY_ALGORITHM, key, parsed.signature, message);
  } catch {
    ok = false;
  }
  if (!ok) return { status: "invalid" };

  const expiresAt = parsed.payload.exp * 1000;
  const msLeft = expiresAt - nowMs;
  const trial = parsed.payload.trial === true;
  if (msLeft <= 0) return { status: "expired", payload: parsed.payload, expiresAt, daysLeft: 0, trial };
  return { status: "valid", payload: parsed.payload, expiresAt, daysLeft: Math.ceil(msLeft / 86_400_000), trial };
}
