"use client";

import { useEffect, useState } from "react";
import { statsText, normalizeStatsLocale, type StatsText } from "../lib/stats-i18n";

type Stats = {
  totalVisits: number;
  uniqueVisitors: number;
  installs: number;
  reviewCount: number;
  avgRating: number;
};
type Review = { display_name: string; rating: number; comment: string; created_at: string };

const box: React.CSSProperties = {
  background: "Canvas",
  color: "CanvasText",
  borderRadius: 10,
  padding: 16,
  width: "min(520px, 92vw)",
  maxHeight: "86vh",
  overflow: "auto",
  boxShadow: "0 10px 40px rgba(0,0,0,.35)",
  fontSize: 14,
};

const barButton: React.CSSProperties = {
  font: "inherit",
  color: "inherit",
  background: "transparent",
  border: "1px solid currentColor",
  borderRadius: 6,
  padding: "2px 10px",
  cursor: "pointer",
};

function Stars({ value }: { value: number }) {
  return <span aria-label={`${value} / 5`}>{"★".repeat(value)}{"☆".repeat(5 - value)}</span>;
}

function ReviewDialog({ onClose, tx, rtl }: { onClose: () => void; tx: StatsText; rtl: boolean }) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let off = false;
    fetch("/api/reviews", { cache: "no-store", credentials: "same-origin" })
      .then((r) => r.json())
      .then((d) => {
        if (off || !d.ok) return;
        setReviews(d.reviews ?? []);
        if (d.mine) {
          setRating(d.mine.rating);
          setComment(d.mine.comment);
        }
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, []);

  async function submit() {
    if (rating < 1) {
      setMsg(tx.pickStar);
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        credentials: "same-origin",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ rating, comment }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.status === 401) setMsg(tx.loginFirst);
      else if (d.ok) setMsg(tx.thanks);
      else setMsg(tx.failed);
    } catch {
      setMsg(tx.network);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      onClick={onClose}
      style={{ position: "fixed", inset: 0, background: "rgba(0,0,0,.45)", zIndex: 9999, display: "grid", placeItems: "center" }}
    >
      <div style={box} dir={rtl ? "rtl" : "ltr"} onClick={(e) => e.stopPropagation()}>
        <h3 style={{ margin: "0 0 8px" }}>{tx.title}</h3>
        <div>
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => setRating(n)}
              aria-label={`${n} star`}
              style={{ background: "none", border: 0, cursor: "pointer", fontSize: 26, color: n <= rating ? "#f5a623" : "gray" }}
            >
              ★
            </button>
          ))}
        </div>
        <textarea
          value={comment}
          maxLength={1000}
          onChange={(e) => setComment(e.target.value)}
          placeholder={tx.placeholder}
          rows={3}
          style={{ width: "100%", marginTop: 8, padding: 8, boxSizing: "border-box", font: "inherit" }}
        />
        <div style={{ display: "flex", gap: 8, marginTop: 8, alignItems: "center", flexWrap: "wrap" }}>
          <button type="button" onClick={submit} disabled={busy} style={{ padding: "6px 14px" }}>
            {tx.submit}
          </button>
          <button type="button" onClick={onClose} style={{ padding: "6px 14px" }}>
            {tx.close}
          </button>
          <span style={{ fontSize: 13 }}>{msg}</span>
        </div>
        <hr style={{ margin: "14px 0" }} />
        {reviews.length === 0 && <p style={{ opacity: 0.7 }}>{tx.none}</p>}
        {reviews.map((r, i) => (
          <div key={i} style={{ marginBottom: 12 }}>
            <strong>{r.display_name}</strong>{" "}
            <span style={{ color: "#f5a623" }}><Stars value={r.rating} /></span>
            {r.comment && <div style={{ whiteSpace: "pre-wrap" }}>{r.comment}</div>}
          </div>
        ))}
      </div>
    </div>
  );
}

/** Small status-bar item: visitors, installs, average rating, and the review dialog. */
export default function SiteStats({ locale = "en" }: { locale?: string }) {
  const tx = statsText(locale);
  const rtl = normalizeStatsLocale(locale) === "ar";
  const [stats, setStats] = useState<Stats | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let off = false;
    fetch("/api/stats")
      .then((r) => r.json())
      .then((d) => {
        if (!off && d.ok) setStats(d);
      })
      .catch(() => {});
    return () => {
      off = true;
    };
  }, []);

  return (
    <>
      <span title={tx.tip}>
        {stats
          ? `👥 ${stats.uniqueVisitors} · ⬇ ${stats.installs} · ★ ${stats.reviewCount ? stats.avgRating.toFixed(1) : "–"} (${stats.reviewCount})`
          : "—"}
      </span>
      <button type="button" onClick={() => setOpen(true)} style={barButton}>
        {tx.review}
      </button>
      {open && <ReviewDialog onClose={() => setOpen(false)} tx={tx} rtl={rtl} />}
    </>
  );
}
