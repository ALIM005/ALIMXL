"use client";

import { useEffect, useRef, useState } from "react";
import { logActivity } from "../../support/activity";
import { Badge, Field, PageHead, btnGhost, btnPrimary, inputCls, num, useStore } from "../../production/ui";
import { ITEM_KEY, MOVE_KEY, WH_KEY, nextSeq, onHand, receiveCost, seedItems, seedMoves, seedWarehouses, stamp } from "../data";
import type { Item, Move, Warehouse } from "../data";

interface Detector {
  detect: (v: HTMLVideoElement) => Promise<{ rawValue: string }[]>;
}
type DetectorCtor = new (o: { formats: string[] }) => Detector;

export default function ScannerPage() {
  const [items, setItems] = useStore<Item[]>(ITEM_KEY, seedItems);
  const [moves, setMoves] = useStore<Move[]>(MOVE_KEY, seedMoves);
  const [whs] = useStore<Warehouse[]>(WH_KEY, seedWarehouses);
  const active = whs.filter((w) => w.active);
  const [code, setCode] = useState("");
  const [hit, setHit] = useState<Item | null>(null);
  const [missed, setMissed] = useState("");
  const [wh, setWh] = useState(active[0]?.id ?? "");
  const [qty, setQty] = useState("1");
  const [history, setHistory] = useState<{ code: string; name: string; at: string }[]>([]);
  const [camera, setCamera] = useState(false);
  const [cameraError, setCameraError] = useState("");
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const supported = typeof window !== "undefined" && "BarcodeDetector" in window;

  const stopCamera = () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    timerRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setCamera(false);
  };

  useEffect(() => () => {
    if (timerRef.current !== null) window.clearInterval(timerRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
  }, []);

  const lookup = (raw: string) => {
    const c = raw.trim();
    if (!c) return;
    const found = items.find((i) => i.barcode === c || i.sku.toLowerCase() === c.toLowerCase() || i.id === c) ?? null;
    setHit(found);
    setMissed(found ? "" : c);
    setHistory((h) => [{ code: c, name: found?.name ?? "Not found", at: stamp() }, ...h].slice(0, 10));
    setCode("");
  };

  const startCamera = async () => {
    setCameraError("");
    try {
      const Ctor = (window as unknown as { BarcodeDetector: DetectorCtor }).BarcodeDetector;
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
      streamRef.current = stream;
      setCamera(true);
      await new Promise((r) => setTimeout(r, 50));
      const v = videoRef.current;
      if (!v) return;
      v.srcObject = stream;
      await v.play();
      const det = new Ctor({ formats: ["ean_13", "ean_8", "upc_a", "upc_e", "code_128", "code_39", "qr_code"] });
      timerRef.current = window.setInterval(async () => {
        try {
          const res = await det.detect(v);
          if (res.length > 0) {
            lookup(res[0].rawValue);
            stopCamera();
          }
        } catch {
          /* ignore frame errors */
        }
      }, 400);
    } catch {
      setCameraError("The camera could not be opened. Allow camera access, or use a USB scanner or type the code.");
      stopCamera();
    }
  };

  const act = (type: "Receipt" | "Issue") => {
    if (!hit || !wh) return;
    const n = parseFloat(qty);
    if (!(n > 0)) {
      window.alert("Enter a quantity above zero.");
      return;
    }
    const have = onHand(moves, hit.id, wh);
    if (type === "Issue" && n > have) {
      window.alert(`Only ${num(have)} ${hit.unit} here.`);
      return;
    }
    if (type === "Receipt") {
      const total = onHand(moves, hit.id);
      setItems((p) => p.map((i) => (i.id === hit.id ? { ...i, cost: receiveCost(total, i.cost, n, i.cost) } : i)));
    }
    setMoves((p) => [...p, { id: nextSeq("MV", p.map((x) => x.id)), at: stamp(), item: hit.id, wh, type, qty: type === "Issue" ? -n : n, unitCost: hit.cost, ref: "Scanner", note: "" }]);
    logActivity("Logistics", `Scan ${type.toLowerCase()}: ${hit.name} x ${n}`);
    setQty("1");
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-5">
      <PageHead title="Scanner" desc="Scan or type a barcode, SKU or item code, then receive or issue stock on the spot." />
      <div className="mb-4 rounded-2xl border border-[#CFE5D5] bg-white p-4">
        <form onSubmit={(e) => { e.preventDefault(); lookup(code); }} className="flex gap-2">
          <input autoFocus className={inputCls} placeholder="Click here, then scan with a USB scanner or type and press Enter" value={code} onChange={(e) => setCode(e.target.value)} />
          <button className={btnPrimary} type="submit">Find</button>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {supported ? (camera ? <button className={btnGhost} onClick={stopCamera}>Stop camera</button> : <button className={btnGhost} onClick={startCamera}>Scan with camera</button>) : <span className="text-xs text-[#4B6355]">This browser cannot read barcodes from the camera. Use a USB or Bluetooth scanner (it types the code for you) or Chrome or Edge on a phone.</span>}
          {cameraError && <span className="text-xs font-semibold text-red-600">{cameraError}</span>}
        </div>
        {camera && <video ref={videoRef} playsInline muted className="mt-3 w-full max-w-md rounded-xl bg-black" />}
      </div>

      {missed && <p className="mb-4 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">No item has the code <b>{missed}</b>. Add the barcode to the item in Live Stock.</p>}

      {hit && (
        <div className="mb-4 rounded-2xl border border-[#CFE5D5] bg-white p-4">
          <div className="mb-2 flex flex-wrap items-center gap-2"><h2 className="text-lg font-black text-[#0B2E17]">{hit.name}</h2><Badge kind="info">{hit.sku}</Badge></div>
          <div className="mb-3 flex flex-wrap gap-2 text-sm text-[#0B2E17]">{whs.map((w) => <span key={w.id} className="rounded-full bg-[#F2FAF5] px-3 py-1">{w.name}: <b>{num(onHand(moves, hit.id, w.id))}</b> {hit.unit}</span>)}</div>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Warehouse"><select className={inputCls} value={wh} onChange={(e) => setWh(e.target.value)}>{active.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select></Field>
            <Field label="Quantity"><input type="number" min="0" className={inputCls} value={qty} onChange={(e) => setQty(e.target.value)} /></Field>
          </div>
          <div className="flex gap-2"><button className={btnPrimary} onClick={() => act("Receipt")}>Receive</button><button className={btnGhost} onClick={() => act("Issue")}>Issue</button></div>
        </div>
      )}

      {history.length > 0 && (
        <div className="rounded-2xl border border-[#CFE5D5] bg-white p-4">
          <p className="mb-2 text-xs font-bold uppercase text-[#4B6355]">Recent scans</p>
          <ul className="space-y-1 text-sm text-[#0B2E17]">{history.map((h, i) => <li key={i}>{h.at} - <b>{h.code}</b> - {h.name}</li>)}</ul>
        </div>
      )}
    </main>
  );
}
