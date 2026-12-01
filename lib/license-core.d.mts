export const LICENSE_PREFIX: "ALX1";

export interface LicensePayload {
  v: 1;
  plan: "pro";
  id: string;
  email: string;
  iat: number;
  exp: number;
  /** Present and true only for free-trial licenses. */
  trial?: boolean;
}

export interface LicenseResult {
  status: "valid" | "expired" | "invalid" | "not-configured";
  payload?: LicensePayload;
  expiresAt?: number;
  daysLeft?: number;
  /** True when the license is a free trial. */
  trial?: boolean;
}

export function base64UrlToBytes(text: string): Uint8Array;
export function bytesToBase64Url(bytes: Uint8Array): string;
export function parseLicenseCode(code: string): {
  clean: string;
  payloadPart: string;
  signature: Uint8Array;
  payload: Record<string, unknown>;
} | null;
export function verifyLicense(
  code: string,
  publicKeyJwk: JsonWebKey | null,
  nowMs: number,
): Promise<LicenseResult>;
