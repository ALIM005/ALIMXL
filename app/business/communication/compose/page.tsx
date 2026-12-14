"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Field, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, today, useStore } from "../../production/ui";
import { CUS_KEY, INV_KEY, SET_KEY, money, seedCustomers, seedInvoices, seedSettings } from "../../sales/data";
import type { Customer, Invoice, Settings } from "../../sales/data";
import { SUP_KEY, seedSuppliers } from "../../purchase/data";
import type { Supplier } from "../../purchase/data";
import { CCFG_KEY, CHANNELS, MAN_KEY, MSG_KEY, PREF_KEY, TPL_KEY, buildContacts, contextFor, inQuiet, linkFor, merge, seedConfig, seedManual, seedMessages, seedPrefs, seedTemplates, smsInfo, stamp } from "../data";
import type { Channel, CommConfig, CommMsg, Manual, Pref, Template } from "../data";

export default function ComposePage() {
  const [msgs, setMsgs] = useStore<CommMsg[]>(MSG_KEY, seedMessages);
  const [tpls] = useStore<Template[]>(TPL_KEY, seedTemplates);
  const [prefs] = useStore<Pref[]>(PREF_KEY, seedPrefs);
  const [manual] = useStore<Manual[]>(MAN_KEY, seedManual);
  const [cfg] = useStore<CommConfig>(CCFG_KEY, seedConfig);
  const [customers] = useStore<Customer[]>(CUS_KEY, seedCustomers);
  const [suppliers] = useStore<Supplier[]>(SUP_KEY, seedSuppliers);
  const [invoices] = useStore<Invoice[]>(INV_KEY, seedInvoices);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [channel, setChannel] = useState<Channel>("SMS");
  const [who, setWho] = useState("");
  const [custom, setCustom] = useState("");
  const [tpl, setTpl] = useState("");
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const now = new Date();
  const hm = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  const contacts = useMemo(() => buildContacts(customers, suppliers, manual, prefs, cfg.countryCode), [customers, suppliers, manual, prefs, cfg.countryCode]);
  const contact = contacts.find((c) => c.key === who) ?? null;

  const address = channel === "Email" ? (contact?.email ?? custom.trim()) : contact ? contact.e164 : custom.trim() ? toAddr(custom, cfg.countryCode) : "";
  const info = smsInfo(body);
  const unresolved = merge(body, {}).missing;
  const quiet = inQuiet(hm, cfg.quietFrom, cfg.quietTo);
  const blocked = !!contact?.optOut;
  const ok = !!address && body.trim().length > 0 && unresolved.length === 0 && !blocked && (channel !== "Email" || subject.trim().length > 0);

  function toAddr(raw: string, cc: string) {
    const d = raw.replace(/\D/g, "");
    if (!d) return "";
    return raw.trim().startsWith("+") ? `+${d}` : d.startsWith("0") ? `+${cc}${d.slice(1)}` : `+${d}`;
  }

  const applyTemplate = (id: string, c = contact) => {
    setTpl(id);
    const t = tpls.find((x) => x.id === id);
    if (!t) return;
    const vars = c ? contextFor(c, invoices, settings, today()) : { company: settings.company, currency: settings.currency };
    const text = merge(t.body, vars).text.replace(/\s+\{company\}/, "");
    setBody(text + (cfg.signature ? `\n${cfg.signature}` : ""));
    if (channel === "Email" && !subject) setSubject(t.name);
  };

  const pickContact = (key: string) => {
    setWho(key);
    const c = contacts.find((x) => x.key === key) ?? null;
    if (tpl) applyTemplate(tpl, c);
  };

  const log = (status: CommMsg["status"]) => {
    const id = nextId("MSG", msgs.map((m) => m.id));
    setMsgs((p) => [...p, { id, channel, direction: "out", contact: contact?.key ?? "", name: contact?.name ?? (custom.trim() || address), address, subject, body: body.trim(), status, at: stamp(), segments: channel === "SMS" ? info.segments : 0, campaign: "" }]);
    logActivity("Communication", `${channel} ${status.toLowerCase()}: ${contact?.name ?? address}`);
  };

  const open = () => {
    if (!ok) return;
    if (quiet && !window.confirm(`It is inside quiet hours (${cfg.quietFrom} to ${cfg.quietTo}). Send anyway?`)) return;
    const link = linkFor(channel, address, subject, body.trim());
    if (channel === "WhatsApp") window.open(link, "_blank", "noopener");
    else window.location.href = link;
    log("Handed off");
    setBody("");
    setTpl("");
  };

  const saveDraft = async () => {
    if (channel === "Email" && address) {
      const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
      try {
        const res = await fetch("/api/email/drafts", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          cache: "no-store",
          body: JSON.stringify({
            to: [{ name: contact?.name, address }],
            subject,
            html: esc(body).replace(/\n/g, "<br>"),
          }),
        });
        if (!res.ok) {
          window.alert(res.status === 401 ? "Please sign in to save drafts to your account." : "Could not save the draft to your account. Check the email address.");
          return;
        }
      } catch {
        window.alert("Could not reach the server. The draft was not saved.");
        return;
      }
    }
    log("Draft");
    setBody("");
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(body);
    } catch {
      window.alert("Could not copy. Select the text and copy it by hand.");
    }
  };

  const money1 = money(settings.currency, info.segments * cfg.costPerSegment);

  return (
    <main className="mx-auto max-w-4xl px-4 py-5">
      <PageHead title="Compose" desc="Write a message and hand it to your phone's SMS app, WhatsApp or your email program. Every hand-off is logged." />
      <p className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">This workspace has no SMS gateway, so it cannot deliver messages by itself. It opens your own SMS, WhatsApp or email app with the text filled in. Mark the result in the Message Log.</p>
      <div className="mb-4 flex flex-wrap gap-2">{CHANNELS.map((c) => <Chip key={c} active={channel === c} onClick={() => setChannel(c)}>{c}</Chip>)}</div>
      <div className="rounded-2xl border border-[#CFE5D5] bg-white p-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Contact">
            <select className={inputCls} value={who} onChange={(e) => pickContact(e.target.value)}>
              <option value="">Type a number or address instead</option>
              {contacts.map((c) => <option key={c.key} value={c.key}>{c.name} ({c.kind}){c.optOut ? " - do not contact" : ""}</option>)}
            </select>
          </Field>
          {!contact ? <Field label={channel === "Email" ? "Email address" : "Phone number"}><input className={inputCls} value={custom} onChange={(e) => setCustom(e.target.value)} /></Field> : (
            <Field label="Will be sent to"><div className="flex h-[42px] items-center gap-2 text-sm text-[#0B2E17]">{address || <Badge kind="bad">no valid {channel === "Email" ? "email" : "phone"}</Badge>}{contact.optOut && <Badge kind="bad">opted out</Badge>}</div></Field>
          )}
        </div>
        <Field label="Template">
          <select className={inputCls} value={tpl} onChange={(e) => applyTemplate(e.target.value)}>
            <option value="">No template</option>
            {tpls.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </Field>
        {channel === "Email" && <Field label="Subject"><input className={inputCls} value={subject} onChange={(e) => setSubject(e.target.value)} /></Field>}
        <Field label="Message"><textarea rows={6} className={inputCls} value={body} onChange={(e) => setBody(e.target.value)} /></Field>

        {channel === "SMS" && (
          <div className="mb-3 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat label="Encoding" value={info.encoding} sub={info.encoding === "Unicode" ? "Bangla and emoji use Unicode" : "plain Latin text"} />
            <Stat label="Characters" value={info.length} sub={`${info.perSegment} per part`} />
            <Stat label="SMS parts" value={info.segments} />
            <Stat label="Estimated cost" value={money1} sub="at your rate per part" />
          </div>
        )}
        <div className="mb-3 space-y-1 text-sm">
          {unresolved.length > 0 && <p className="font-semibold text-amber-700">Fill these placeholders first: {unresolved.map((u) => `{${u}}`).join(", ")}. This contact has no data for them.</p>}
          {blocked && <p className="font-semibold text-red-600">This contact asked not to be contacted.</p>}
          {quiet && <p className="font-semibold text-amber-700">Quiet hours are active ({cfg.quietFrom} to {cfg.quietTo}).</p>}
        </div>
        <div className="flex flex-wrap gap-2">
          <button className={btnPrimary} disabled={!ok} onClick={open}>Open in {channel === "Email" ? "email app" : channel === "SMS" ? "SMS app" : "WhatsApp"} and log</button>
          <button className={btnGhost} disabled={!body.trim()} onClick={copy}>Copy text</button>
          <button className={btnGhost} disabled={!body.trim()} onClick={saveDraft}>Save draft</button>
        </div>
      </div>
    </main>
  );
}
