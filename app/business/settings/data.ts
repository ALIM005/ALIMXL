import type { Action, Role } from "../security/lib";

export const BIZ_KEY = "alimxl.biz.profile.v1";
export const BR_KEY = "alimxl.biz.branches.v1";
export const USR_KEY = "alimxl.biz.users.v1";
export const TAX_KEY = "alimxl.biz.taxcodes.v1";

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export interface Profile {
  legalName: string;
  tin: string;
  tradeLicense: string;
  phone: string;
  email: string;
  website: string;
  fiscalStart: number;
}

export interface Branch {
  id: string;
  name: string;
  code: string;
  address: string;
  phone: string;
  manager: string;
  head: boolean;
  active: boolean;
}

export type UserStatus = "Active" | "Invited" | "Disabled";

export interface BUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  role: string;
  branch: string;
  staff: string;
  status: UserStatus;
  note: string;
}

export interface TaxCode {
  id: string;
  name: string;
  rate: number;
  active: boolean;
  def: boolean;
}

export const seedProfile = (): Profile => ({ legalName: "", tin: "", tradeLicense: "", phone: "", email: "", website: "", fiscalStart: 7 });

export const seedBranches = (): Branch[] => [{ id: "BR-1001", name: "Head Office", code: "HO", address: "", phone: "", manager: "", head: true, active: true }];

export const seedTaxCodes = (): TaxCode[] => [
  { id: "TX-1001", name: "No tax", rate: 0, active: true, def: true },
  { id: "TX-1002", name: "VAT (sample rate)", rate: 15, active: true, def: false },
];

export const seedUsers = (): BUser[] => [
  { id: "U-1001", name: "Business Owner", email: "owner@example.com", phone: "", role: "R-1001", branch: "BR-1001", staff: "", status: "Active", note: "Sample user. Replace with the real owner." },
];

export const validEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

export const rolePerms = (r: Role | undefined, module: string): Action[] => (r ? r.perms[module] ?? [] : []);

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const str = (v: unknown): v is string => typeof v === "string";
const numb = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);

export interface Bundle {
  app: "alimxl-business-settings";
  version: 1;
  exportedAt: string;
  settings: { currency: string; taxRate: number; termsDays: number; company: string; address: string; taxNo: string };
  profile: Profile;
  branches: Branch[];
  users: BUser[];
  taxCodes: TaxCode[];
}

export function parseBundle(raw: string): { ok: true; data: Bundle } | { ok: false; error: string } {
  let j: unknown;
  try {
    j = JSON.parse(raw);
  } catch {
    return { ok: false, error: "The file is not valid JSON." };
  }
  if (!isObj(j) || j.app !== "alimxl-business-settings" || j.version !== 1) return { ok: false, error: "This is not an ALIMXL Business Settings file (version 1)." };
  const s = j.settings;
  if (!isObj(s) || !str(s.currency) || !numb(s.taxRate) || !numb(s.termsDays) || !str(s.company) || !str(s.address) || !str(s.taxNo)) return { ok: false, error: "The company settings in the file are incomplete." };
  const p = j.profile;
  if (!isObj(p) || !str(p.legalName) || !str(p.tin) || !str(p.tradeLicense) || !str(p.phone) || !str(p.email) || !str(p.website) || !numb(p.fiscalStart)) return { ok: false, error: "The company profile in the file is incomplete." };
  const br = j.branches;
  if (!Array.isArray(br) || !br.every((b) => isObj(b) && str(b.id) && str(b.name) && str(b.code) && str(b.address) && str(b.phone) && str(b.manager) && typeof b.head === "boolean" && typeof b.active === "boolean")) return { ok: false, error: "The branch list in the file is invalid." };
  if (br.length === 0 || br.filter((b) => (b as Branch).head).length !== 1) return { ok: false, error: "The file must contain exactly one head office." };
  const us = j.users;
  if (!Array.isArray(us) || !us.every((u) => isObj(u) && str(u.id) && str(u.name) && str(u.email) && str(u.phone) && str(u.role) && str(u.branch) && str(u.staff) && (u.status === "Active" || u.status === "Invited" || u.status === "Disabled") && str(u.note))) return { ok: false, error: "The user list in the file is invalid." };
  const tx = j.taxCodes;
  if (!Array.isArray(tx) || !tx.every((t) => isObj(t) && str(t.id) && str(t.name) && numb(t.rate) && typeof t.active === "boolean" && typeof t.def === "boolean")) return { ok: false, error: "The tax codes in the file are invalid." };
  if (tx.length > 0 && tx.filter((t) => (t as TaxCode).def).length !== 1) return { ok: false, error: "The file must have exactly one default tax code." };
  const data = j as unknown as Bundle;
  if (data.settings.taxRate < 0 || data.settings.taxRate > 100 || data.settings.termsDays < 0 || data.settings.termsDays > 365) return { ok: false, error: "The tax rate or payment terms are out of range." };
  if (data.profile.fiscalStart < 1 || data.profile.fiscalStart > 12) return { ok: false, error: "The fiscal year start month is invalid." };
  if (data.taxCodes.some((t) => t.rate < 0 || t.rate > 100)) return { ok: false, error: "A tax rate in the file is out of range." };
  return { ok: true, data };
}
