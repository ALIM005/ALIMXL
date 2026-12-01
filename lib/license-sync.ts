import { activateLicense, readLicenseState, removeLicense } from "./license";

export type SyncOutcome =
  | "activated"
  | "none"
  | "revoked"
  | "sign-in-required"
  | "not-configured"
  | "error";

/** Asks the server whether the signed-in account has a paid license, and applies it on this device. */
export async function syncLicense(): Promise<SyncOutcome> {
  try {
    const response = await fetch("/api/license/sync", { method: "POST", cache: "no-store" });
    if (response.status === 401) return "sign-in-required";
    const data: { ok?: boolean; state?: string; code?: string; error?: string } = await response
      .json()
      .catch(() => ({}));
    if (!response.ok || !data.ok) return data.error === "not-configured" ? "not-configured" : "error";

    if (data.state === "active" && data.code) {
      const result = await activateLicense(data.code);
      return result.status === "valid" ? "activated" : "error";
    }
    if (data.state === "revoked") {
      const current = await readLicenseState();
      if (current.hasCode && current.trial !== true) {
        removeLicense();
        return "revoked";
      }
      return "none";
    }
    return "none";
  } catch {
    return "error";
  }
}
