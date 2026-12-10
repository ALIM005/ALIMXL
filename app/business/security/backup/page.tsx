"use client";

import { useMemo, useRef, useState } from "react";
import { logActivity } from "../../support/activity";
import { LAST_BACKUP_KEY } from "../lib";
import { Badge, Empty, Field, PageHead, Stat, btnGhost, btnPrimary, inputCls, td, th, tableWrap, today } from "../../production/ui";

const PREFIX = "alimxl.";
const bs = (u: Uint8Array) => u as unknown as BufferSource;

interface Plain {
  app: "ALIMXL";
  v: 1;
  created: string;
  data: Record<string, string>;
}

interface Sealed {
  app: "ALIMXL";
  v: 1;
  enc: true;
  salt: string;
  iv: string;
  payload: string;
}

const toB64 = (bytes: Uint8Array) => {
  let s = "";
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(s);
};
const fromB64 = (b64: string) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0));

async function deriveKey(pass: string, salt: Uint8Array) {
  const base = await crypto.subtle.importKey("raw", new TextEncoder().encode(pass), "PBKDF2", false, ["deriveKey"]);
  return crypto.subtle.deriveKey({ name: "PBKDF2", salt: bs(salt), iterations: 250000, hash: "SHA-256" }, base, { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
}

async function seal(plain: Plain, pass: string): Promise<Sealed> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await deriveKey(pass, salt);
  const cipher = await crypto.subtle.encrypt({ name: "AES-GCM", iv: bs(iv) }, key, new TextEncoder().encode(JSON.stringify(plain)));
  return { app: "ALIMXL", v: 1, enc: true, salt: toB64(salt), iv: toB64(iv), payload: toB64(new Uint8Array(cipher)) };
}

async function unseal(s: Sealed, pass: string): Promise<Plain> {
  const key = await deriveKey(pass, fromB64(s.salt));
  const raw = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bs(fromB64(s.iv)) }, key, bs(fromB64(s.payload)));
  return JSON.parse(new TextDecoder().decode(raw)) as Plain;
}

function collect() {
  const data: Record<string, string> = {};
  for (let i = 0; i < localStorage.length; i++) {
    const k = localStorage.key(i);
    if (k && k.startsWith(PREFIX) && k !== LAST_BACKUP_KEY) {
      const v = localStorage.getItem(k);
      if (v !== null) data[k] = v;
    }
  }
  return data;
}

const records = (v: string) => {
  try {
    const p: unknown = JSON.parse(v);
    return Array.isArray(p) ? String(p.length) : "-";
  } catch {
    return "-";
  }
};

export default function BackupPage() {
  const [tick, setTick] = useState(0);
  const [pass, setPass] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState("");
  const fileRef = useRef<HTMLInputElement | null>(null);

  const rows = useMemo(() => {
    void tick;
    const data = collect();
    return Object.entries(data)
      .map(([key, value]) => ({ key, size: value.length, count: records(value) }))
      .sort((a, b) => b.size - a.size);
  }, [tick]);

  const totalKb = Math.round(rows.reduce((s, r) => s + r.size, 0) / 102.4) / 10;

  const exportNow = async () => {
    if (rows.length === 0) {
      setMsg("There is no data to back up yet.");
      return;
    }
    if (pass && pass.length < 8) {
      setMsg("Use a passphrase of at least 8 characters, or leave it empty for an unencrypted file.");
      return;
    }
    setBusy(true);
    try {
      const plain: Plain = { app: "ALIMXL", v: 1, created: new Date().toISOString(), data: collect() };
      const out = pass ? await seal(plain, pass) : plain;
      const url = URL.createObjectURL(new Blob([JSON.stringify(out)], { type: "application/json" }));
      const a = document.createElement("a");
      a.href = url;
      a.download = `alimxl-backup-${today()}${pass ? "-encrypted" : ""}.json`;
      a.click();
      URL.revokeObjectURL(url);
      localStorage.setItem(LAST_BACKUP_KEY, new Date().toISOString());
      logActivity("Security", `Backup exported (${rows.length} data sets, ${pass ? "encrypted" : "not encrypted"})`);
      setMsg(pass ? "Encrypted backup downloaded. Keep the passphrase safe: without it the file cannot be opened." : "Backup downloaded. This file is not encrypted, so store it somewhere private.");
    } catch {
      setMsg("Backup failed.");
    } finally {
      setBusy(false);
    }
  };

  const restore = async (file: File) => {
    setBusy(true);
    try {
      const parsed = JSON.parse(await file.text()) as Plain | Sealed;
      if (parsed.app !== "ALIMXL" || parsed.v !== 1) throw new Error("format");
      let plain: Plain;
      if ("enc" in parsed) {
        if (!pass) {
          setMsg("This backup is encrypted. Enter its passphrase above, then choose the file again.");
          return;
        }
        plain = await unseal(parsed, pass);
      } else {
        plain = parsed;
      }
      const entries = Object.entries(plain.data).filter(([k, v]) => k.startsWith(PREFIX) && typeof v === "string");
      if (entries.length === 0) throw new Error("empty");
      if (!window.confirm(`Restore ${entries.length} data sets from this backup? Current data in this browser for the same sets will be replaced.`)) return;
      for (const [k, v] of entries) localStorage.setItem(k, v);
      logActivity("Security", `Backup restored (${entries.length} data sets)`);
      window.location.reload();
    } catch {
      setMsg("Could not restore. The file is not a valid ALIMXL backup, or the passphrase is wrong.");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const wipe = () => {
    const answer = window.prompt("This deletes ALL ALIMXL business data stored in this browser. Type DELETE to confirm.");
    if (answer !== "DELETE") return;
    for (const k of Object.keys(collect())) localStorage.removeItem(k);
    setTick((t) => t + 1);
    setMsg("All local business data was deleted.");
  };

  return (
    <main className="mx-auto max-w-5xl px-4 py-5">
      <PageHead title="Backup & Restore" desc="Business data lives in this browser only. Back it up regularly, and move it between computers with a backup file." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Data sets" value={rows.length} />
        <Stat label="Size" value={`${totalKb} KB`} />
        <Stat label="Last backup" value={(() => { const v = typeof window === "undefined" ? null : localStorage.getItem(LAST_BACKUP_KEY); return v ? v.slice(0, 10) : "Never"; })()} />
      </div>

      <div className="mb-5 rounded-2xl border border-[#CFE5D5] bg-white p-4">
        <Field label="Passphrase (optional, 8+ characters). Encrypts the backup with AES-256; also needed to restore an encrypted file.">
          <input type="password" autoComplete="new-password" className={`${inputCls} max-w-sm`} value={pass} onChange={(e) => setPass(e.target.value)} />
        </Field>
        <div className="flex flex-wrap gap-2">
          <button className={btnPrimary} disabled={busy} onClick={exportNow}>Download backup</button>
          <button className={btnGhost} disabled={busy} onClick={() => fileRef.current?.click()}>Restore from file...</button>
          <button className={btnGhost} disabled={busy} onClick={wipe}>Delete all local data</button>
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void restore(f); }} />
        </div>
        {msg && <p className="mt-3 text-sm text-[#0B2E17]">{msg}</p>}
      </div>

      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]">
            <tr><th className={th}>Data set</th><th className={`${th} text-right`}>Records</th><th className={`${th} text-right`}>Size</th></tr>
          </thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((r) => (
              <tr key={r.key}>
                <td className={td}>{r.key.replace(PREFIX, "")}</td>
                <td className={`${td} text-right`}>{r.count}</td>
                <td className={`${td} text-right`}>{(r.size / 1024).toFixed(1)} KB</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No business data stored in this browser yet." />}
      </div>
      <p className="mt-3 text-xs text-[#4B6355]"><Badge kind="info">Note</Badge> Sign-in and licence data are kept by the server and are not part of this backup.</p>
    </main>
  );
}
