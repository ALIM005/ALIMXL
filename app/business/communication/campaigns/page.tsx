"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, Field, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, td, th, tableWrap, today, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { downloadCsv } from "../../reports/lib";
import { CUS_KEY, INV_KEY, SET_KEY, invStatus, money, seedCustomers, seedInvoices, seedSettings } from "../../sales/data";
import type { Customer, Invoice, Settings } from "../../sales/data";
import { SUP_KEY, seedSuppliers } from "../../purchase/data";
import type { Supplier } from "../../purchase/data";
import { CCFG_KEY, CHANNELS, MAN_KEY, MSG_KEY, PREF_KEY, TPL_KEY, buildContacts, contextFor, inQuiet, linkFor, merge, seedConfig, seedManual, seedMessages, seedPrefs, seedTemplates, smsInfo, stamp } from "../data";
import type { Channel, CommConfig, CommMsg, Manual, Pref, Template } from "../data";

const AUDIENCES = ["Customers with overdue invoices", "All customers", "All suppliers", "Everyone"] as const;

export default function CampaignsPage() {
  const [msgs, setMsgs] = useStore<CommMsg[]>(MSG_KEY, seedMessages);
  const [tpls] = useStore<Template[]>(TPL_KEY, seedTemplates);
  const [prefs] = useStore<Pref[]>(PREF_KEY, seedPrefs);
  const [manual] = useStore<Manual[]>(MAN_KEY, seedManual);
  const [cfg] = useStore<CommConfig>(CCFG_KEY, seedConfig);
  const [customers] = useStore<Customer[]>(CUS_KEY, seedCustomers);
  const [suppliers] = useStore<Supplier[]>(SUP_KEY, seedSuppliers);
  const [invoices] = useStore<Invoice[]>(INV_KEY, seedInvoices);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [aud, setAud] = useState<(typeof AUDIENCES)[number]>(AUDIENCES[0]);
  const [channel, setChannel] = useState<Channel>("SMS");
  const [tplId, setTplId] = useState(tpls[0]?.id ?? "");
  const [done, setDone] = useState<string[]>([]);
  const now = today();
  const m = (n: number) => money(settings.currency, n);
  const tpl = tpls.find((t) => t.id === tplId);

  const rows = useMemo(() => {
    const contacts = buildContacts(customers, suppliers, manual, prefs, cfg.countryCode);
    const overdue = new Set(invoices.filter((i) => invStatus(i, now) === "Overdue").map((i) => `cus:${i.customer}`));
    const pool = contacts.filter((c) => (aud === "Customers with overdue invoices" ? overdue.has(c.key) : aud === "All customers" ? c.kind === "Customer" : aud === "All suppliers" ? c.kind === "Supplier" : true));
    return pool.map((c) => {
      const vars = contextFor(c, invoices, settings, now);
      const r = tpl ? merge(tpl.body, vars) : { text: "", missing: [] as string[] };
      const text = r.text.replace(/\s+\{company\}/, "") + (cfg.signature ? `\n${cfg.signature}` : "");
      const address = channel === "Email" ? c.email : c.e164;
      let skip = "";
      if (c.optOut) skip = "opted out";
      else if (!address) skip = channel === "Email" ? "no email" : "no valid phone";
      else if (r.missing.filter((k) => k !== "company").length > 0) skip = `missing ${r.missing.filter((k) => k !== "company").join(", ")}`;
      return { c, text, address, skip, segs: channel === "SMS" ? smsInfo(text).segments : 0 };
    });
  }, [aud, channel, tpl, customers, suppliers, manual, prefs, cfg, invoices, settings, now]);

  const ready = rows.filter((r) => !r.skip);
  const totalSegs = ready.reduce((s, r) => s + r.segs, 0);
  const campaignName = `${aud} - ${tpl?.name ?? ""} - ${now}`;

  const logOne = (r: (typeof rows)[number], status: CommMsg["status"]) => {
    setMsgs((p) => [...p, { id: nextId("MSG", p.map((x) => x.id)), channel, direction: "out", contact: r.c.key, name: r.c.name, address: r.address, subject: channel === "Email" ? tpl?.name ?? "" : "", body: r.text, status, at: stamp(), segments: r.segs, campaign: campaignName }]);
    setDone((d) => [...d, r.c.key]);
  };

  const send = (r: (typeof rows)[number]) => {
    const hmNow = new Date();
    const hm = `${String(hmNow.getHours()).padStart(2, "0")}:${String(hmNow.getMinutes()).padStart(2, "0")}`;
    if (inQuiet(hm, cfg.quietFrom, cfg.quietTo) && !window.confirm(`Quiet hours are active (${cfg.quietFrom} to ${cfg.quietTo}). Send anyway?`)) return;
    const link = linkFor(channel, r.address, tpl?.name ?? "", r.text);
    if (channel === "WhatsApp") window.open(link, "_blank", "noopener");
    else window.location.assign(link);
    logOne(r, "Handed off");
    logActivity("Communication", `Campaign ${channel}: ${r.c.name}`);
  };

  const exportCsv = () => {
    const out: (string | number)[][] = [["Name", channel === "Email" ? "Email" : "Phone (E.164)", "Message", "SMS parts"]];
    for (const r of ready) out.push([r.c.name, r.address, r.text, r.segs]);
    downloadCsv(`campaign-${now}.csv`, out);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Campaigns" desc="Personalise one template for a whole audience. Opted-out contacts and missing numbers are skipped for you." right={<button className={btnGhost} disabled={ready.length === 0} onClick={exportCsv}>Export ready list (CSV)</button>} />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <Field label="Audience"><select className={inputCls} value={aud} onChange={(e) => { setAud(e.target.value as (typeof AUDIENCES)[number]); setDone([]); }}>{AUDIENCES.map((a) => <option key={a}>{a}</option>)}</select></Field>
        <Field label="Template"><select className={inputCls} value={tplId} onChange={(e) => { setTplId(e.target.value); setDone([]); }}>{tpls.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select></Field>
        <div><span className="mb-1 block text-xs font-semibold text-[#35523F]">Channel</span><div className="flex gap-2">{CHANNELS.map((c) => <Chip key={c} active={channel === c} onClick={() => { setChannel(c); setDone([]); }}>{c}</Chip>)}</div></div>
      </div>
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="In audience" value={rows.length} />
        <Stat label="Ready" value={ready.length} />
        <Stat label="Skipped" value={rows.length - ready.length} />
        <Stat label={channel === "SMS" ? "SMS parts" : "Messages"} value={channel === "SMS" ? totalSegs : ready.length} sub={channel === "SMS" ? `about ${m(totalSegs * cfg.costPerSegment)}` : undefined} />
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Contact</th><th className={th}>Message preview</th><th className={th}>Status</th><th className={th} /></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((r) => {
              const sent = done.includes(r.c.key);
              const kind: Kind = sent ? "ok" : r.skip ? "bad" : "info";
              return (
                <tr key={r.c.key}>
                  <td className={td}><div className="font-semibold">{r.c.name}</div><div className="text-xs text-[#4B6355]">{r.address || "-"}</div></td>
                  <td className={`${td} max-w-md text-sm`}>{r.skip ? <span className="text-[#4B6355]">-</span> : r.text}{channel === "SMS" && !r.skip && <div className="text-xs text-[#4B6355]">{r.segs} part(s)</div>}</td>
                  <td className={td}><Badge kind={kind}>{sent ? "Handed off" : r.skip ? `Skipped: ${r.skip}` : "Ready"}</Badge></td>
                  <td className={td}>{!r.skip && !sent && <button className={btnPrimary} onClick={() => send(r)}>Open and log</button>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="Nobody in this audience." />}
      </div>
      <p className="mt-3 text-xs text-[#4B6355]">Without a gateway each message opens one at a time. For a large list, export the ready list and upload it to your SMS provider.</p>
    </main>
  );
}
