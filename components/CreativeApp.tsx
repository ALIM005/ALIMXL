"use client";
// Opens the editor straight away with a Visiting Card. The New Document popover is inside the editor (+ New button).
// The editor is created in the browser only: it makes time-based ids (Date.now), which Next.js cannot prerender on the server.
import { useState, useSyncExternalStore } from "react";
import CreativeEditor from "./CreativeEditor";
import { artboardFromTemplate } from "../lib/creative/creative-templates.mjs";
import { createPrintDocument } from "../lib/creative/creative-model.mjs";

const noopSubscribe = () => () => {};

function CreativeStart() {
  const [initial] = useState(() => {
    const a = artboardFromTemplate("visiting-card");
    return createPrintDocument({ name: a ? String(a.name).split(" / ").pop() : "Untitled", artboard: a ?? undefined });
  });
  return <CreativeEditor initial={initial} />;
}

export default function CreativeApp() {
  const inBrowser = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (!inBrowser) {
    return (
      <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#0f1115", color: "#9ca3af", fontFamily: "system-ui, sans-serif" }}>
        ALIMXL Creative
      </div>
    );
  }
  return <CreativeStart />;
}
