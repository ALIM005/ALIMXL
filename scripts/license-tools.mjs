#!/usr/bin/env node
// Company-side tool. NEVER ship this file's private key output inside the app.
//   node scripts/license-tools.mjs keygen
//   node scripts/license-tools.mjs issue <email> <days> [private-key-file]
import { webcrypto as crypto } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { randomUUID } from "node:crypto";

const PREFIX = "ALX1";
const PRIVATE_FILE = "license-private.jwk.json";
const ALGORITHM = { name: "ECDSA", namedCurve: "P-256" };

const b64url = (bytes) =>
  Buffer.from(bytes).toString("base64").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");

export async function generateKeys() {
  const pair = await crypto.subtle.generateKey(ALGORITHM, true, ["sign", "verify"]);
  const privateJwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  const publicJwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  delete publicJwk.key_ops;
  delete publicJwk.ext;
  return { privateJwk, publicJwk };
}

export async function issueLicense({ email, days, privateJwk, now = Date.now(), id = randomUUID() }) {
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("A valid email is required.");
  if (!Number.isInteger(days) || days < 1 || days > 3660) throw new Error("days must be a whole number from 1 to 3660.");
  const iat = Math.floor(now / 1000);
  const payload = { v: 1, plan: "pro", id, email: email.trim().toLowerCase(), iat, exp: iat + days * 86400 };
  const payloadPart = b64url(new TextEncoder().encode(JSON.stringify(payload)));
  const key = await crypto.subtle.importKey("jwk", privateJwk, ALGORITHM, false, ["sign"]);
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    key,
    new TextEncoder().encode(`${PREFIX}.${payloadPart}`),
  );
  return `${PREFIX}.${payloadPart}.${b64url(new Uint8Array(signature))}`;
}

async function main() {
  const [command, ...args] = process.argv.slice(2);

  if (command === "keygen") {
    if (existsSync(PRIVATE_FILE)) {
      console.error(`${PRIVATE_FILE} already exists. Refusing to overwrite it (old licenses would stop working).`);
      process.exit(1);
    }
    const { privateJwk, publicJwk } = await generateKeys();
    writeFileSync(PRIVATE_FILE, JSON.stringify(privateJwk), { mode: 0o600 });
    console.log(`Private key saved to ${PRIVATE_FILE}. Keep it secret and back it up. Do NOT commit it.`);
    console.log("\nPaste this PUBLIC key into lib/license-public-key.ts:\n");
    console.log(JSON.stringify(publicJwk));
    return;
  }

  if (command === "issue") {
    const [email, daysText, file = PRIVATE_FILE] = args;
    if (!email || !daysText) {
      console.error("Usage: node scripts/license-tools.mjs issue <email> <days> [private-key-file]");
      process.exit(1);
    }
    const privateJwk = JSON.parse(readFileSync(file, "utf8"));
    console.log(await issueLicense({ email, days: Number(daysText), privateJwk }));
    return;
  }

  console.error("Commands: keygen | issue <email> <days> [private-key-file]");
  process.exit(1);
}

import { fileURLToPath } from "node:url";
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
