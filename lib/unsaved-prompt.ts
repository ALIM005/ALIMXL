export type UnsavedChoice = "save" | "discard" | "cancel";

let openPrompt: Promise<UnsavedChoice> | null = null;

export function showUnsavedChangesPrompt(workbookName: string): Promise<UnsavedChoice> {
  if (typeof document === "undefined") return Promise.resolve("discard");
  if (openPrompt) return openPrompt;

  openPrompt = new Promise<UnsavedChoice>((resolve) => {
    const overlay = document.createElement("div");
    overlay.setAttribute("role", "dialog");
    overlay.setAttribute("aria-modal", "true");
    overlay.style.cssText =
      "position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.45);font-family:Inter,system-ui,sans-serif;";

    const box = document.createElement("div");
    box.style.cssText =
      "width:min(460px,92vw);background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 18px 50px rgba(0,0,0,.4);border:2px solid #d4a017;";

    const head = document.createElement("div");
    head.style.cssText =
      "background:linear-gradient(135deg,#064e1c,#0b7a2e);color:#fff;padding:12px 16px;font-weight:800;font-size:15px;";
    head.textContent = "Save Document?";

    const body = document.createElement("div");
    body.style.cssText = "padding:16px;color:#1f2937;";
    const title = document.createElement("div");
    title.style.cssText = "font-weight:800;font-size:15px;margin-bottom:6px;";
    title.textContent = "Save changes to \u201C" + workbookName + "\u201D before closing?";
    const sub = document.createElement("div");
    sub.style.cssText = "font-size:13px;color:#4b5563;";
    sub.textContent = "Your changes will be lost if you don\u2019t save them. \u09B8\u09C7\u09AD \u09A8\u09BE \u0995\u09B0\u09B2\u09C7 \u09AA\u09B0\u09BF\u09AC\u09B0\u09CD\u09A4\u09A8 \u09B9\u09BE\u09B0\u09BE\u09AC\u09C7\u0964";
    body.appendChild(title);
    body.appendChild(sub);

    const row = document.createElement("div");
    row.style.cssText = "display:flex;gap:8px;justify-content:flex-end;padding:0 16px 16px;";

    const finish = (choice: UnsavedChoice) => {
      document.removeEventListener("keydown", onKey, true);
      overlay.remove();
      openPrompt = null;
      resolve(choice);
    };

    const mk = (label: string, choice: UnsavedChoice, style: string) => {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = label;
      b.style.cssText = "padding:8px 16px;border-radius:8px;font-weight:700;font-size:13px;cursor:pointer;" + style;
      b.addEventListener("click", () => finish(choice));
      row.appendChild(b);
      return b;
    };

    const saveBtn = mk("Save", "save", "background:linear-gradient(135deg,#f5c542,#d4a017);color:#3b2a00;border:1px solid #b8860b;");
    mk("Don\u2019t Save", "discard", "background:#fff;color:#1f2937;border:1px solid #9ca3af;");
    mk("Cancel", "cancel", "background:#fff;color:#1f2937;border:1px solid #9ca3af;");

    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopPropagation();
        finish("cancel");
      }
    }
    document.addEventListener("keydown", onKey, true);

    box.appendChild(head);
    box.appendChild(body);
    box.appendChild(row);
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    saveBtn.focus();
  });

  return openPrompt;
}
