"use client";

import { useEffect } from "react";

const VID_KEY = "alimxl_vid";
const VISIT_KEY = "alimxl_visit_sent";

function getVisitorId(): string | null {
  try {
    let id = localStorage.getItem(VID_KEY);
    if (!id || !/^[0-9a-f-]{36}$/i.test(id)) {
      id = crypto.randomUUID();
      localStorage.setItem(VID_KEY, id);
    }
    return id;
  } catch {
    return null;
  }
}

function send(kind: "visit" | "install"): void {
  const vid = getVisitorId();
  if (!vid) return;
  fetch("/api/track", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ vid, kind }),
    keepalive: true,
  }).catch(() => {});
}

/** Counts one visit per browser session and one install per visitor. Renders nothing. */
export default function SiteTracker() {
  useEffect(() => {
    try {
      if (!sessionStorage.getItem(VISIT_KEY)) {
        sessionStorage.setItem(VISIT_KEY, "1");
        send("visit");
      }
    } catch {
      /* storage blocked: skip counting */
    }
    const onInstalled = () => send("install");
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);

  return null;
}
