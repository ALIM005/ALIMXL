#!/usr/bin/env node
// Company-side tool. NEVER ship this file's private key output inside the app.
//   node scripts/license-tools.mjs keygen
//   node scripts/license-tools.mjs issue <email> <days> [private-key-file] [--trial]
import { webcrypto as crypto } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { issueLicense } from "../lib/license-issue.mjs";

export { issueLicense };

const PRIVATE_FILE = "license-private.jwk.json";
const ALGORITHM = { name: "ECDSA", namedCurve: "P-256" };

export async function generateKeys() {
  const pair = await crypto.subtle.generateKey(ALGORITHM, true, ["sign", "verify"]);
  const privateJwk = await crypto.subtle.exportKey("jwk", pair.privateKey);
  const publicJwk = await crypto.subtle.exportKey("jwk", pair.publicKey);
  delete publicJwk.key_ops;
  delete publicJwk.ext;
  return { privateJwk, publicJwk };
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
    const trial = args.includes("--trial");
    const [email, daysText, file = PRIVATE_FILE] = args.filter((a) => a !== "--trial");
    if (!email || !daysText) {
      console.error("Usage: node scripts/license-tools.mjs issue <email> <days> [private-key-file] [--trial]");
      process.exit(1);
    }
    const privateJwk = JSON.parse(readFileSync(file, "utf8"));
    console.log(await issueLicense({ email, days: Number(daysText), privateJwk, trial }));
    return;
  }

  console.error("Commands: keygen | issue <email> <days> [private-key-file] [--trial]");
  process.exit(1);
}

import { fileURLToPath } from "node:url";
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
