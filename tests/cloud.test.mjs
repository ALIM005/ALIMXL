import test from "node:test";
import assert from "node:assert/strict";
import { packCloudData, unpackCloudData, isPackedCloudData, CLOUD_FORMAT } from "../lib/cloud-codec.mjs";
import { checkCloudQuota, summarizeCloudUsage, limitsForTier, CLOUD_LIMITS } from "../lib/cloud-limits.mjs";

test("cloud codec: round trip keeps data exactly", async () => {
  const data = { id: "a", name: "বাংলা ✓", rows: Array.from({ length: 2000 }, (_, i) => [i, `text ${i}`, i / 7, null]) };
  const packed = await packCloudData(data);
  assert.equal(packed.format, CLOUD_FORMAT);
  assert.ok(isPackedCloudData(packed));
  assert.deepEqual(await unpackCloudData(packed), data);
});

test("cloud codec: compression makes repetitive data much smaller", async () => {
  const data = { cells: Array.from({ length: 50_000 }, () => ["Employee", "2026-01-01", 8]) };
  const raw = JSON.stringify(data).length;
  const packed = await packCloudData(data);
  assert.ok(packed.payload.length < raw / 10, `packed ${packed.payload.length} vs raw ${raw}`);
});

test("cloud codec: files saved without compression still open", async () => {
  const legacy = { id: "old", sheets: [{ name: "Sheet1" }] };
  assert.equal(await unpackCloudData(legacy), legacy);
  assert.ok(!isPackedCloudData(legacy));
});

test("cloud codec: damaged and oversized data give clear errors", async () => {
  await assert.rejects(unpackCloudData({ format: CLOUD_FORMAT, payload: "not base64 !!" }), /could not be read/);
  await assert.rejects(unpackCloudData({ format: CLOUD_FORMAT, payload: "AAAA" }), /could not be read/);
  const packed = await packCloudData({ big: "x".repeat(100_000) });
  await assert.rejects(unpackCloudData(packed, 1000), /too large to open/);
});

test("cloud limits: plan allowances", () => {
  assert.deepEqual({ ...limitsForTier("trial") }, { maxFiles: 5, maxBytes: 5_000_000 });
  assert.deepEqual({ ...limitsForTier("pro") }, { maxFiles: 25, maxBytes: 25_000_000 });
  assert.equal(limitsForTier("free"), null);
  assert.equal(limitsForTier("anything"), null);
  assert.ok(Object.isFrozen(CLOUD_LIMITS));
});

test("cloud limits: free tier cannot save", () => {
  const r = checkCloudQuota({ tier: "free", rows: [], id: "a", size: 10 });
  assert.equal(r.ok, false);
  assert.equal(r.status, 403);
  assert.equal(r.code, "pro-required");
});

test("cloud limits: file count, replacing an existing file is allowed", () => {
  const rows = Array.from({ length: 5 }, (_, i) => ({ id: "f" + i, size_bytes: 1000 }));
  const full = checkCloudQuota({ tier: "trial", rows, id: "new", size: 1000 });
  assert.equal(full.ok, false);
  assert.equal(full.code, "quota-files");
  assert.match(full.message, /upgrade to Pro/);
  assert.equal(checkCloudQuota({ tier: "trial", rows, id: "f2", size: 1000 }).ok, true);
  const pro = Array.from({ length: 24 }, (_, i) => ({ id: "f" + i, size_bytes: 1000 }));
  assert.equal(checkCloudQuota({ tier: "pro", rows: pro, id: "new", size: 1000 }).ok, true);
  assert.equal(checkCloudQuota({ tier: "pro", rows: [...pro, { id: "z", size_bytes: 1 }], id: "new", size: 1000 }).code, "quota-files");
});

test("cloud limits: storage counts other files, not the one being replaced", () => {
  const rows = [{ id: "a", size_bytes: 3_000_000 }, { id: "b", size_bytes: "1500000" }];
  const over = checkCloudQuota({ tier: "trial", rows, id: "c", size: 600_000 });
  assert.equal(over.ok, false);
  assert.equal(over.code, "quota-storage");
  assert.equal(over.status, 413);
  assert.match(over.message, /5 MB/);
  assert.equal(checkCloudQuota({ tier: "trial", rows, id: "a", size: 3_400_000 }).ok, true);
  assert.equal(checkCloudQuota({ tier: "trial", rows, id: "a", size: 3_600_000 }).ok, false);
});

test("cloud limits: usage summary", () => {
  assert.equal(summarizeCloudUsage("free", []), null);
  assert.deepEqual(summarizeCloudUsage("pro", [{ id: "a", size_bytes: 10 }, { id: "b", size_bytes: "5" }]), {
    tier: "pro", maxFiles: 25, maxBytes: 25_000_000, usedFiles: 2, usedBytes: 15,
  });
});
