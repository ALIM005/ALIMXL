// Server-side license signing. NEVER import this file from client code: it needs the PRIVATE key.
// Used by scripts/license-tools.mjs (command line) and app/api/license/* (server routes).
import { webcrypto as crypto, randomUUID } from "node:crypto";

const PREFIX = "ALX1";
const ALGORITHM = { name: "ECDSA", namedCurve: "P-256" };

const b64url = (bytes) =>
  Buffer.from(bytes).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export async function issueLicense({ email, days, privateJwk, now = Date.now(), id = randomUUID(), trial = false }) {
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("A valid email is required.");
  if (!Number.isInteger(days) || days < 1 || days > 3660) throw new Error("days must be a whole number from 1 to 3660.");
  const iat = Math.floor(now / 1000);
  const payload = { v: 1, plan: "pro", id, email: email.trim().toLowerCase(), iat, exp: iat + days * 86400 };
  if (trial) payload.trial = true;
  const payloadPart = b64url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey("jwk", privateJwk, ALGORITHM, false, ["sign"]);
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    new TextEncoder().encode(`${PREFIX}.${payloadPart}`),
  );
  return `${PREFIX}.${payloadPart}.${b64url(new Uint8Array(signature))}`;
}
