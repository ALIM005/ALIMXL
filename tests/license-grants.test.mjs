import test from "node:test";
import assert from "node:assert/strict";
import { DAY_MS, grantTerms, parseGrantRequest, pickActiveGrant, syncDecision } from "../lib/license-grants.mjs";
import { verifyLicense } from "../lib/license-core.mjs";
import { issueLicense } from "../lib/license-issue.mjs";
import { generateKeys } from "../scripts/license-tools.mjs";

const NOW = Date.UTC(2027, 0, 1);
const row = (days, startOffsetDays, status = "active", id = "x") => ({
  license_id: id,
  started_at: new Date(NOW + startOffsetDays * DAY_MS).toISOString(),
  days,
  expires_at: new Date(NOW + (startOffsetDays + days) * DAY_MS).toISOString(),
  status,
});

test("grant request: good input is cleaned up", () => {
  const r = parseGrantRequest({ action: "grant", email: "  Client@Example.COM ", days: 365, note: "bkash 3399" });
  assert.equal(r.ok, true);
  assert.equal(r.value.email, "client@example.com");
  assert.equal(r.value.days, 365);
  assert.equal(r.value.plan, "pro");
});

test("grant request: bad input is rejected", () => {
  assert.equal(parseGrantRequest(null).ok, false);
  assert.equal(parseGrantRequest({ action: "delete", email: "a@b.co" }).error, "invalid-action");
  assert.equal(parseGrantRequest({ action: "grant", email: "nope", days: 30 }).error, "invalid-email");
  assert.equal(parseGrantRequest({ action: "grant", email: "a@b.co", days: 0 }).error, "invalid-days");
  assert.equal(parseGrantRequest({ action: "grant", email: "a@b.co", days: 1.5 }).error, "invalid-days");
  assert.equal(parseGrantRequest({ action: "grant", email: "a@b.co", days: 5000 }).error, "invalid-days");
  assert.equal(parseGrantRequest({ action: "revoke", email: "a@b.co" }).ok, true);
});

test("the longest active grant wins; expired and revoked ones are ignored", () => {
  const grants = [row(30, -100, "active", "old"), row(365, -10, "active", "new"), row(900, 0, "revoked", "bad")];
  assert.equal(pickActiveGrant(grants, NOW).license_id, "new");
  assert.equal(pickActiveGrant([row(30, -100)], NOW), null);
});

test("a first purchase starts today for the requested days", () => {
  const t = grantTerms([], 365, NOW);
  assert.equal(t.days, 365);
  assert.equal(t.startedAt, NOW);
  assert.equal(t.expiresAt, NOW + 365 * DAY_MS);
});

test("a renewal keeps the unused days of the current license", () => {
  const t = grantTerms([row(365, -65)], 365, NOW);
  assert.equal(t.days, 365 + 300);
});

test("renewal never exceeds the maximum term", () => {
  assert.equal(grantTerms([row(3000, 0)], 3000, NOW).days, 3660);
});

test("sync decision: active, revoked, none", () => {
  assert.equal(syncDecision([row(365, 0)], NOW).state, "active");
  assert.equal(syncDecision([row(365, 0, "revoked")], NOW).state, "revoked");
  assert.equal(syncDecision([row(365, 0, "revoked"), row(30, 0)], NOW).state, "active");
  assert.equal(syncDecision([], NOW).state, "none");
  assert.equal(syncDecision([row(30, -100)], NOW).state, "none");
});

test("the server re-signs a stored grant into the identical, valid license", async () => {
  const { privateJwk, publicJwk } = await generateKeys();
  const grant = row(365, 0, "active", "lic-1");
  const sign = () =>
    issueLicense({ email: "c@e.co", days: grant.days, privateJwk, now: new Date(grant.started_at).getTime(), id: grant.license_id });
  const a = await sign();
  const b = await sign();
  const r = await verifyLicense(a, publicJwk, NOW + 10 * DAY_MS);
  assert.equal(r.status, "valid");
  assert.equal(r.trial, false);
  assert.equal(r.daysLeft, 355);
  assert.equal((await verifyLicense(a, publicJwk, NOW + 366 * DAY_MS)).status, "expired");
  assert.equal(JSON.parse(Buffer.from(a.split(".")[1], "base64url")).id, JSON.parse(Buffer.from(b.split(".")[1], "base64url")).id);
});
