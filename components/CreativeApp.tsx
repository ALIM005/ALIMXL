"use client";
// Opens the editor straight away with a Visiting Card. The New Document popover is inside the editor (+ New button).
import { useState } from "react";
import CreativeEditor from "./CreativeEditor";
import { artboardFromTemplate } from "../lib/creative/creative-templates.mjs";
import { createPrintDocument } from "../lib/creative/creative-model.mjs";

export default function CreativeApp() {
  const [initial] = useState(() => {
    const a = artboardFromTemplate("visiting-card");
    return createPrintDocument({ name: a ? String(a.name).split(" / ").pop() : "Untitled", artboard: a ?? undefined });
  });
  return <CreativeEditor initial={initial} />;
}
