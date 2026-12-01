export const DAY_MS: number;
export const MAX_DAYS: number;
export interface GrantRow {
  license_id: string;
  email?: string;
  plan?: string;
  started_at: string | number;
  days: number;
  expires_at: string | number;
  status: "active" | "revoked";
}
export function normalizeEmail(value: unknown): string;
export function parseGrantRequest(body: unknown):
  | {
      ok: true;
      value:
        | { action: "grant"; email: string; days: number; note: string; plan: string }
        | { action: "revoke"; email: string }
        | { action: "status"; email: string };
    }
  | { ok: false; error: string };
export function pickActiveGrant<T extends GrantRow>(grants: T[], now: number): T | null;
export function grantTerms(grants: GrantRow[], requestedDays: number, now: number): { startedAt: number; days: number; expiresAt: number };
export function syncDecision<T extends GrantRow>(grants: T[], now: number): { state: "active"; grant: T } | { state: "revoked" } | { state: "none" };
