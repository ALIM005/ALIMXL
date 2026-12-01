import { readFileSync } from "node:fs";
import { issueLicense } from "../lib/license-issue.mjs";
import { verifyLicense } from "../lib/license-core.mjs";

const line = readFileSync(".env.local", "utf8").split(/\r?\n/).find((l) => l.startsWith("LICENSE_PRIVATE_JWK="));
if (!line) { console.log("FAIL 1: LICENSE_PRIVATE_JWK is not in .env.local"); process.exit(1); }
let priv;
try {
  const raw = line.slice(line.indexOf("=") + 1).trim().replace(/^'+|'+$/g, "").replace(/^"|"$/g, "");
  priv = JSON.parse(raw);
} catch { console.log("FAIL 1: LICENSE_PRIVATE_JWK is not valid one-line JSON"); process.exit(1); }
console.log("1. private key in .env.local: readable JSON,", priv.d ? "has secret part" : "MISSING 'd' (not a private key!)");

const src = readFileSync("lib/license-public-key.ts", "utf8");
const pick = (k) => (src.match(new RegExp('[{,\\s]"?' + k + '"?\\s*:\\s*"([^"]+)"')) || [])[1];
const pub = { kty: "EC", crv: "P-256", x: pick("x"), y: pick("y") };
console.log("2. public key in lib/license-public-key.ts:", pub.x && pub.y ? "found" : "EMPTY");

const match = priv.x === pub.x && priv.y === pub.y;
console.log("3. private and public key pair up:", match ? "YES" : "NO");

try {
  const code = await issueLicense({ email: "doctor@test.local", days: 1, privateJwk: priv, trial: true });
  const result = await verifyLicense(code, pub.x && pub.y ? pub : null, Date.now());
  console.log("4. real sign + verify test (same as the browser does):", result.status.toUpperCase());
} catch (e) {
  console.log("4. signing failed:", e.message);
}

if (!match) {
  const fixed = { kty: "EC", crv: "P-256", x: priv.x, y: priv.y };
  console.log("\nFIX: put this PUBLIC key into lib/license-public-key.ts (it is not secret):\n");
  console.log(JSON.stringify(fixed));
}
