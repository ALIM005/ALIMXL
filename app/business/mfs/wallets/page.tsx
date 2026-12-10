"use client";

import { useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, num, td, th, tableWrap, useStore } from "../../production/ui";
import { CFG_KEY, CLOSE_KEY, PROVIDERS, TX_KEY, WAL_KEY, position, round2, seedConfig, seedTxs, seedWallets } from "../data";
import type { CloseRec, MfsCfg, Provider, Tx, Wallet } from "../data";

export default function WalletsPage() {
  const [wallets, setWallets] = useStore<Wallet[]>(WAL_KEY, seedWallets);
  const [txs] = useStore<Tx[]>(TX_KEY, seedTxs);
  const [closes] = useStore<CloseRec[]>(CLOSE_KEY, () => []);
  const [cfg, setCfg] = useStore<MfsCfg>(CFG_KEY, seedConfig);
  const [editing, setEditing] = useState<Provider | "new" | null>(null);
  const [form, setForm] = useState({ provider: "bKash" as Provider, number: "", opening: "0" });
  const [cash, setCash] = useState(String(cfg.openingCash));
  const pos = position(txs, wallets, closes, cfg);
  const locked = closes.length > 0;
  const free = PROVIDERS.filter((p) => !wallets.some((w) => w.provider === p));

  const open = (w?: Wallet) => {
    setForm(w ? { provider: w.provider, number: w.number, opening: String(w.opening) } : { provider: free[0] ?? "bKash", number: "", opening: "0" });
    setEditing(w ? w.provider : "new");
  };

  const save = () => {
    const opening = parseFloat(form.opening || "0");
    if (!form.number.trim() || !(opening >= 0)) return window.alert("Enter the wallet number and a valid opening float.");
    if (editing === "new") setWallets((p) => [...p, { provider: form.provider, number: form.number.trim(), opening, active: true }]);
    else setWallets((p) => p.map((w) => (w.provider === editing ? { ...w, number: form.number.trim(), opening: locked ? w.opening : opening } : w)));
    logActivity("MFS", `Wallet saved: ${form.provider}`);
    setEditing(null);
  };

  const toggle = (w: Wallet) => {
    if (w.active && Math.abs(pos.floats[w.provider] ?? 0) > 0) return window.alert("This wallet still has e-float. Move it to the bank first.");
    setWallets((p) => p.map((x) => (x.provider === w.provider ? { ...x, active: !x.active } : x)));
  };

  const saveCash = () => {
    const v = parseFloat(cash);
    if (!(v >= 0)) return window.alert("Enter a valid opening cash amount.");
    setCfg((c) => ({ ...c, openingCash: v }));
  };

  return (
    <main className="mx-auto max-w-4xl px-4 py-5">
      <PageHead title="Wallets and Float" desc="Your agent wallets and the e-float each holds, plus the opening cash. Opening balances lock after the first day close." right={free.length > 0 ? <button className={btnPrimary} onClick={() => open()}>+ Add wallet</button> : undefined} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Stat label="Cash in hand" value={num(pos.cash)} />
        <Stat label="Total e-float" value={num(round2(Object.values(pos.floats).reduce((s, v) => s + v, 0)))} />
        <Stat label="Last day close" value={pos.base?.date ?? "none yet"} />
      </div>
      <div className="mb-5 flex flex-wrap items-end gap-3 rounded-2xl border border-[#CFE5D5] bg-white p-4">
        <Field label="Opening cash in hand"><input type="number" min="0" className={inputCls} value={cash} disabled={locked} onChange={(e) => setCash(e.target.value)} /></Field>
        <button className={btnGhost} disabled={locked} onClick={saveCash}>Save</button>
        {locked && <span className="mb-4 text-xs text-[#4B6355]">Locked because a day has been closed.</span>}
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Wallet</th><th className={`${th} text-right`}>Opening float</th><th className={`${th} text-right`}>Float now</th><th className={th}>Status</th><th className={th} /></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {wallets.map((w) => {
              const bal = pos.floats[w.provider] ?? 0;
              return (
                <tr key={w.provider}>
                  <td className={td}><div className="font-semibold">{w.provider}</div><div className="text-xs text-[#4B6355]">{w.number}</div></td>
                  <td className={`${td} text-right`}>{num(w.opening)}</td>
                  <td className={`${td} text-right font-bold`}>{num(bal)}</td>
                  <td className={td}>{!w.active ? <Badge kind="mute">Inactive</Badge> : bal < cfg.lowFloat ? <Badge kind="warn">Low float</Badge> : <Badge kind="ok">OK</Badge>}</td>
                  <td className={td}><div className="flex gap-2"><button className={btnGhost} onClick={() => open(w)}>Edit</button><button className={btnGhost} onClick={() => toggle(w)}>{w.active ? "Deactivate" : "Activate"}</button></div></td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {wallets.length === 0 && <Empty text="No wallets yet." />}
      </div>

      {editing && (
        <Modal title={editing === "new" ? "Add wallet" : `Edit ${editing}`} onClose={() => setEditing(null)}>
          {editing === "new" && <Field label="Provider"><select className={inputCls} value={form.provider} onChange={(e) => setForm({ ...form, provider: e.target.value as Provider })}>{free.map((p) => <option key={p}>{p}</option>)}</select></Field>}
          <Field label="Agent wallet number"><input className={inputCls} value={form.number} onChange={(e) => setForm({ ...form, number: e.target.value })} /></Field>
          <Field label={`Opening e-float${locked && editing !== "new" ? " (locked)" : ""}`}><input type="number" min="0" className={inputCls} value={form.opening} disabled={locked && editing !== "new"} onChange={(e) => setForm({ ...form, opening: e.target.value })} /></Field>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setEditing(null)}>Cancel</button><button className={btnPrimary} onClick={save}>Save</button></div>
        </Modal>
      )}
    </main>
  );
}
