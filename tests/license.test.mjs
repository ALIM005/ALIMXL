import test from "node:test";
import assert from "node:assert/strict";
import { verifyLicense, parseLicenseCode } from "../lib/license-core.mjs";
import { generateKeys, issueLicense } from "../scripts/license-tools.mjs";

const DAY = 86_400_000;
const NOW = Date.UTC(2027, 0, 1);
const { privateJwk, publicJwk } = await generateKeys();
const other = await generateKeys();
const make = (days = 365, email = "user@example.com") =>
  issueLicense({ email, days, privateJwk, now: NOW });

test("valid license is accepted and reports days left", async () => {
  const result = await verifyLicense(await make(365), publicJwk, NOW + 10 * DAY);
  assert.equal(result.status, "valid");
  assert.equal(result.daysLeft, 355);
  assert.equal(result.payload.email, "user@example.com");
});

test("license works for the full term and ends automatically", async () => {
  const code = await make(365);
  assert.equal((await verifyLicense(code, publicJwk, NOW + 364 * DAY)).status, "valid");
  assert.equal((await verifyLicense(code, publicJwk, NOW + 365 * DAY)).status, "expired");
  assert.equal((await verifyLicense(code, publicJwk, NOW + 400 * DAY)).status, "expired");
});

test("code signed by a different key is rejected", async () => {
  const code = await issueLicense({ email: "a@b.co", days: 30, privateJwk: other.privateJwk, now: NOW });
  assert.equal((await verifyLicense(code, publicJwk, NOW)).status, "invalid");
});

test("editing the payload (longer expiry) breaks the signature", async () => {
  const code = await make(30);
  const [prefix, payloadPart, sig] = code.split(".");
  const payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString());
  payload.exp += 5 * 365 * 86400;
  const forged = [prefix, Buffer.from(JSON.stringify(payload)).toString("base64url"), sig].join(".");
  assert.equal((await verifyLicense(forged, publicJwk, NOW)).status, "invalid");
});

test("garbage, empty and oversized codes are invalid", async () => {
  for (const bad of ["", "abc", "ALX1.x.y", "ALX2.a.b", null, undefined, 42, "ALX1." + "A".repeat(5000) + ".B"]) {
    assert.equal((await verifyLicense(bad, publicJwk, NOW)).status, "invalid");
  }
  assert.equal(parseLicenseCode("ALX1..."), null);
});

test("whitespace and line breaks inside a pasted code are tolerated", async () => {
  const code = await make(30);
  const wrapped = code.replace(/(.{40})/g, "$1\n  ");
  assert.equal((await verifyLicense(wrapped, publicJwk, NOW)).status, "valid");
});

test("no public key configured", async () => {
  assert.equal((await verifyLicense(await make(30), null, NOW)).status, "not-configured");
});

test("issuing rejects bad input", async () => {
  await assert.rejects(issueLicense({ email: "nope", days: 30, privateJwk }));
  await assert.rejects(issueLicense({ email: "a@b.co", days: 0, privateJwk }));
  await assert.rejects(issueLicense({ email: "a@b.co", days: 1.5, privateJwk }));
});

test("non-canonical spellings of the same signature are rejected", async () => {
  const [prefix, payloadPart, sig] = (await make(30)).split(".");
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
  for (const c of chars) {
    if (c === sig.slice(-1)) continue;
    const mutated = [prefix, payloadPart, sig.slice(0, -1) + c].join(".");
    assert.notEqual((await verifyLicense(mutated, publicJwk, NOW)).status, "valid");
  }
});

test("old licenses without a trial flag still verify and are not trials", async () => {
  const result = await verifyLicense(await make(30), publicJwk, NOW);
  assert.equal(result.status, "valid");
  assert.equal(result.trial, false);
  assert.equal(Object.hasOwn(result.payload, "trial"), false);
});

test("trial license is valid, flagged as a trial and ends automatically", async () => {
  const code = await issueLicense({ email: "t@example.com", days: 30, privateJwk, now: NOW, trial: true });
  const live = await verifyLicense(code, publicJwk, NOW + 29 * DAY);
  assert.equal(live.status, "valid");
  assert.equal(live.trial, true);
  assert.equal(live.daysLeft, 1);
  const ended = await verifyLicense(code, publicJwk, NOW + 30 * DAY);
  assert.equal(ended.status, "expired");
  assert.equal(ended.trial, true);
});

test("a non-boolean trial value is rejected even when correctly signed", async () => {
  const { webcrypto } = await import("node:crypto");
  const payload = { v: 1, plan: "pro", id: "x1", email: "a@b.co", iat: NOW / 1000, exp: NOW / 1000 + 86400, trial: "yes" };
  const part = Buffer.from(JSON.stringify(payload)).toString("base64url");
  const key = await webcrypto.subtle.importKey("jwk", privateJwk, { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const sig = await webcrypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(`ALX1.${part}`));
  const code = `ALX1.${part}.${Buffer.from(sig).toString("base64url")}`;
  assert.equal((await verifyLicense(code, publicJwk, NOW)).status, "invalid");
});

test("setting trial to true after signing breaks the signature", async () => {
  const [prefix, payloadPart, sig] = (await make(30)).split(".");
  const payload = JSON.parse(Buffer.from(payloadPart, "base64url").toString());
  payload.trial = true;
  const forged = [prefix, Buffer.from(JSON.stringify(payload)).toString("base64url"), sig].join(".");
  assert.equal((await verifyLicense(forged, publicJwk, NOW)).status, "invalid");
});

test("re-signing a trial with the same start time and id restores the identical license terms", async () => {
  const args = { email: "Restore@Example.com", days: 30, privateJwk, now: NOW + 123, id: "trial-1", trial: true };
  const first = await issueLicense(args);
  const second = await issueLicense(args);
  assert.equal(first.split(".")[1], second.split(".")[1]);
  const result = await verifyLicense(second, publicJwk, NOW + 10 * DAY);
  assert.equal(result.status, "valid");
  assert.equal(result.payload.id, "trial-1");
  assert.equal(result.payload.email, "restore@example.com");
  assert.equal(result.trial, true);
});
