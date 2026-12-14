// Cloud save limits, shared by the API routes and the tests. No I/O.
// To change a plan's allowance, edit CLOUD_LIMITS only. Nothing else needs to change.

/** Largest request body accepted for one file (after compression). Vercel rejects bodies above 4.5 MB. */
export const CLOUD_MAX_FILE_BYTES = 3_500_000;
export const CLOUD_MAX_REQUEST_BYTES = 4_000_000;

export const CLOUD_LIMITS = Object.freeze({
  trial: Object.freeze({ maxFiles: 5, maxBytes: 5_000_000 }),
  pro: Object.freeze({ maxFiles: 25, maxBytes: 25_000_000 }),
});

/** Limits for a tier, or null when the tier may not save new files ("free"). */
export function limitsForTier(tier) {
  return tier === "pro" || tier === "trial" ? CLOUD_LIMITS[tier] : null;
}

function planName(tier) {
  return tier === "trial" ? "free trial" : "Pro";
}

function megabytes(bytes) {
  return String(Math.round((bytes / 1_000_000) * 10) / 10);
}

/**
 * Decides whether one file may be saved.
 * rows: the user's current cloud files [{ id, size_bytes }]. size: stored size of the new file in bytes.
 * @returns {{ ok: true } | { ok: false, status: number, code: string, message: string }}
 */
export function checkCloudQuota({ tier, rows, id, size }) {
  const limits = limitsForTier(tier);
  if (!limits) {
    return { ok: false, status: 403, code: "pro-required", message: "Saving new files to the cloud is a Pro feature." };
  }
  const isNew = !rows.some((row) => row.id === id);
  const upgrade = tier === "trial" ? " or upgrade to Pro for more space" : "";
  if (isNew && rows.length >= limits.maxFiles) {
    return {
      ok: false,
      status: 409,
      code: "quota-files",
      message: `Cloud limit reached (${limits.maxFiles} files on your ${planName(tier)} plan). Delete a file${upgrade} and try again.`,
    };
  }
  const othersBytes = rows
    .filter((row) => row.id !== id)
    .reduce((sum, row) => sum + Number(row.size_bytes ?? 0), 0);
  if (othersBytes + size > limits.maxBytes) {
    return {
      ok: false,
      status: 413,
      code: "quota-storage",
      message: `Cloud storage is full (${megabytes(limits.maxBytes)} MB on your ${planName(tier)} plan). Delete a file${upgrade} and try again.`,
    };
  }
  return { ok: true };
}

/** Usage summary shown in My Files. Null when the tier has no cloud allowance. */
export function summarizeCloudUsage(tier, rows) {
  const limits = limitsForTier(tier);
  if (!limits) return null;
  return {
    tier,
    maxFiles: limits.maxFiles,
    maxBytes: limits.maxBytes,
    usedFiles: rows.length,
    usedBytes: rows.reduce((sum, row) => sum + Number(row.size_bytes ?? 0), 0),
  };
}
