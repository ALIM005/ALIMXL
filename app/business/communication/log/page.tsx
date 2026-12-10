"use client";

import { useMemo, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Chip, Empty, Field, Modal, PageHead, Stat, btnGhost, btnPrimary, inputCls, nextId, td, th, tableWrap, useStore } from "../../production/ui";
import type { Kind } from "../../production/ui";
import { downloadCsv } from "../../reports/lib";
import { SET_KEY, money, seedSettings } from "../../sales/data";
import type { Settings } from "../../sales/data";
import { CCFG_KEY, CHANNELS, MSG_KEY, seedConfig, seedMessages, stamp } from "../data";
import type { Channel, CommConfig, CommMsg, MsgStatus } from "../data";

const SK: Record<MsgStatus, Kind> = { Draft: "mute", "Handed off": "info", Delivered: "ok", Failed: "bad", Received: "warn" };
const STATUSES: ("All" | MsgStatus)[] = ["All", "Draft", "Handed off", "Delivered", "Failed", "Received"];

export default function LogPage() {
  const [msgs, setMsgs] = useStore<CommMsg[]>(MSG_KEY, seedMessages);
  const [cfg] = useStore<CommConfig>(CCFG_KEY, seedConfig);
  const [settings] = useStore<Settings>(SET_KEY, seedSettings);
  const [status, setStatus] = useState<"All" | MsgStatus>("All");
  const [channel, setChannel] = useState<"All" | Channel>("All");
  const [q, setQ] = useState("");
  const [thread, setThread] = useState<string | null>(null);
  const [reply, setReply] = useState("");
  const m = (n: number) => money(settings.currency, n);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase();
    return msgs.filter((x) => (status === "All" || x.status === status) && (channel === "All" || x.channel === channel) && (!t || `${x.name} ${x.body} ${x.address}`.toLowerCase().includes(t))).sort((a, b) => (a.at < b.at ? 1 : -1));
  }, [msgs, status, channel, q]);

  const month = new Date().toISOString().slice(0, 7);
  const out = msgs.filter((x) => x.direction === "out" && x.status !== "Draft");
  const parts = out.filter((x) => x.at.startsWith(month)).reduce((s, x) => s + x.segments, 0);

  const mark = (id: string, s: MsgStatus) => setMsgs((p) => p.map((x) => (x.id === id ? { ...x, status: s } : x)));

  const threadMsgs = msgs.filter((x) => x.contact === thread || (!x.contact && `addr:${x.address}` === thread)).sort((a, b) => (a.at < b.at ? -1 : 1));
  const key = (x: CommMsg) => x.contact || `addr:${x.address}`;

  const addReply = () => {
    const last = threadMsgs[threadMsgs.length - 1];
    if (!last || !reply.trim()) return;
    setMsgs((p) => [...p, { id: nextId("MSG", p.map((x) => x.id)), channel: last.channel, direction: "in", contact: last.contact, name: last.name, address: last.address, subject: "", body: reply.trim(), status: "Received", at: stamp(), segments: 0, campaign: "" }]);
    logActivity("Communication", `Reply logged: ${last.name}`);
    setReply("");
  };

  const exportCsv = () => {
    const out2: (string | number)[][] = [["ID", "Time", "Channel", "Direction", "Contact", "Address", "Status", "SMS parts", "Message"]];
    for (const x of rows) out2.push([x.id, x.at, x.channel, x.direction, x.name, x.address, x.status, x.segments, x.body]);
    downloadCsv(`message-log-${month}.csv`, out2);
  };

  return (
    <main className="mx-auto max-w-6xl px-4 py-5">
      <PageHead title="Message Log" desc="Everything handed off, with the outcome you confirm. Open a conversation to see both sides and log a reply." right={<button className={btnGhost} onClick={exportCsv}>Export CSV</button>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Sent this month" value={out.filter((x) => x.at.startsWith(month)).length} />
        <Stat label="Confirmed delivered" value={out.filter((x) => x.status === "Delivered").length} />
        <Stat label="Failed" value={out.filter((x) => x.status === "Failed").length} />
        <Stat label="SMS parts this month" value={parts} sub={`about ${m(parts * cfg.costPerSegment)}`} />
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <input className={`${inputCls} max-w-xs`} placeholder="Search..." value={q} onChange={(e) => setQ(e.target.value)} />
        {STATUSES.map((s) => <Chip key={s} active={status === s} onClick={() => setStatus(s)}>{s}</Chip>)}
        <select className={`${inputCls} w-auto`} value={channel} onChange={(e) => setChannel(e.target.value as "All" | Channel)}><option>All</option>{CHANNELS.map((c) => <option key={c}>{c}</option>)}</select>
      </div>
      <div className={tableWrap}>
        <table className="w-full">
          <thead className="bg-[#F2FAF5]"><tr><th className={th}>Time</th><th className={th}>Contact</th><th className={th}>Message</th><th className={th}>Status</th><th className={th} /></tr></thead>
          <tbody className="divide-y divide-[#E3F4E8]">
            {rows.map((x) => (
              <tr key={x.id}>
                <td className={td}><div className="text-xs">{x.at}</div><div className="text-xs font-bold text-[#00682A]">{x.channel} {x.direction === "in" ? "in" : "out"}</div></td>
                <td className={td}><div className="font-semibold">{x.name}</div><div className="text-xs text-[#4B6355]">{x.address}</div></td>
                <td className={`${td} max-w-md text-sm`}>{x.body}{x.campaign && <div className="text-xs text-[#4B6355]">{x.campaign}</div>}</td>
                <td className={td}><Badge kind={SK[x.status]}>{x.status}</Badge></td>
                <td className={td}>
                  <div className="flex flex-wrap gap-2">
                    {x.direction === "out" && x.status === "Handed off" && <><button className={btnGhost} onClick={() => mark(x.id, "Delivered")}>Delivered</button><button className={btnGhost} onClick={() => mark(x.id, "Failed")}>Failed</button></>}
                    <button className={btnGhost} onClick={() => { setReply(""); setThread(key(x)); }}>Conversation</button>
                    <button className={btnGhost} onClick={() => window.confirm("Delete this log entry?") && setMsgs((p) => p.filter((z) => z.id !== x.id))}>Delete</button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <Empty text="No messages." />}
      </div>

      {thread && (
        <Modal title={`Conversation - ${threadMsgs[0]?.name ?? ""}`} onClose={() => setThread(null)}>
          <div className="mb-3 max-h-[45vh] space-y-2 overflow-y-auto">
            {threadMsgs.map((x) => (
              <div key={x.id} className={`rounded-xl p-2 text-sm ${x.direction === "out" ? "ml-8 bg-[#E3F4E8]" : "mr-8 bg-[#F2F2F2]"}`}>
                <p className="text-[#0B2E17]">{x.body}</p>
                <p className="mt-1 text-[10px] text-[#4B6355]">{x.at} - {x.channel} - {x.status}</p>
              </div>
            ))}
          </div>
          <Field label="Log a reply you received"><input className={inputCls} value={reply} onChange={(e) => setReply(e.target.value)} /></Field>
          <div className="flex justify-end gap-2"><button className={btnGhost} onClick={() => setThread(null)}>Close</button><button className={btnPrimary} onClick={addReply}>Add reply</button></div>
        </Modal>
      )}
    </main>
  );
}
