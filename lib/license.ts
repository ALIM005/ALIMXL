import { verifyLicense, type LicenseResult } from "./license-core.mjs";
import { LICENSE_PUBLIC_KEY_JWK } from "./license-public-key";

const LICENSE_KEY = "alimxl:license:v1";
const LAST_SEEN_KEY = "alimxl:license-last-seen:v1";

export type LicenseState = LicenseResult & { hasCode: boolean };

export const FREE_STATE: LicenseState = { status: "invalid", hasCode: false };

/** Fired in this tab whenever the stored license changes, so every open hook can refresh. */
export const LICENSE_CHANGED_EVENT = "alimxl:license-changed";

function notifyChanged(): void {
  if (typeof window !== "undefined") window.dispatchEvent(new Event(LICENSE_CHANGED_EVENT));
}

function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(key: string, value: string | null): boolean {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

/**
 * Time used for expiry checks. It never goes backwards: if the device clock is
 * set earlier than the latest time we already saw, the later time is used.
 */
function effectiveNow(): number {
  const now = Date.now();
  const seen = Number(readStorage(LAST_SEEN_KEY));
  const latest = Number.isFinite(seen) && seen > now ? seen : now;
  if (latest !== seen) writeStorage(LAST_SEEN_KEY, String(latest));
  return latest;
}

export async function readLicenseState(): Promise<LicenseState> {
  if (typeof window === "undefined") return FREE_STATE;
  const code = readStorage(LICENSE_KEY);
  if (!code) return { status: LICENSE_PUBLIC_KEY_JWK ? "invalid" : "not-configured", hasCode: false };
  const result = await verifyLicense(code, LICENSE_PUBLIC_KEY_JWK, effectiveNow());
  return { ...result, hasCode: true };
}

/** Verifies first; stores the code only when it is genuinely valid. */
export async function activateLicense(code: string): Promise<LicenseState> {
  const result = await verifyLicense(code, LICENSE_PUBLIC_KEY_JWK, effectiveNow());
  if (result.status === "valid") {
    if (!writeStorage(LICENSE_KEY, code.replace(/\s+/g, ""))) {
      return { status: "invalid", hasCode: false };
    }
    notifyChanged();
  }
  return { ...result, hasCode: result.status === "valid" };
}

export function removeLicense(): void {
  writeStorage(LICENSE_KEY, null);
  notifyChanged();
}

/** Raw license code stored in this browser ("" when none). Sent to the AI route for server-side checking. */
export function getStoredLicenseCode(): string {
  if (typeof window === "undefined") return "";
  return readStorage(LICENSE_KEY) ?? "";
}
