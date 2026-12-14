export const CLOUD_MAX_FILE_BYTES: number;
export const CLOUD_MAX_REQUEST_BYTES: number;
export type CloudTierName = "pro" | "trial" | "free";
export interface CloudLimits {
  readonly maxFiles: number;
  readonly maxBytes: number;
}
export const CLOUD_LIMITS: { readonly trial: CloudLimits; readonly pro: CloudLimits };
export function limitsForTier(tier: CloudTierName): CloudLimits | null;
export interface CloudRowSize {
  id: string;
  size_bytes?: number | string | null;
}
export type CloudQuotaResult =
  | { ok: true }
  | { ok: false; status: number; code: string; message: string };
export function checkCloudQuota(input: {
  tier: CloudTierName;
  rows: CloudRowSize[];
  id: string;
  size: number;
}): CloudQuotaResult;
export interface CloudUsage {
  tier: CloudTierName;
  maxFiles: number;
  maxBytes: number;
  usedFiles: number;
  usedBytes: number;
}
export function summarizeCloudUsage(tier: CloudTierName, rows: CloudRowSize[]): CloudUsage | null;
