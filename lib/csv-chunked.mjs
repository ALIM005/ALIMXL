// CSV-কে ছোট ছোট খণ্ডে পার্স করে (ব্রাউজার জমে না) এবং প্রগ্রেস ওভারলে দেখায়।
// পার্সিংয়ের নিয়ম আগের importCsvText-এর সঙ্গে হুবহু এক: কোট, CR/LF/CRLF, ফাঁকা লাইন বাদ।

export async function parseCsvChunked(input, emit, options = {}) {
  const budgetMs = options.budgetMs ?? 30;
  const checkEvery = options.checkEvery ?? 100000;
  const onProgress = options.onProgress;
  const now = options.now ?? (() => Date.now());
  const yieldNow = options.yieldNow ?? (() => new Promise((resolve) => setTimeout(resolve, 0)));

  const len = input.length;
  let row = [];
  let cell = "";
  let inQuotes = false;
  let i = 0;
  let sliceStart = now();

  while (i < len) {
    const stop = Math.min(len, i + checkEvery);
    for (; i < stop; i++) {
      const ch = input[i];
      const next = input[i + 1];

      if (ch === '"') {
        if (inQuotes && next === '"') {
          cell += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
        continue;
      }

      if (ch === "," && !inQuotes) {
        row.push(cell);
        cell = "";
        continue;
      }

      if ((ch === "\n" || ch === "\r") && !inQuotes) {
        if (ch === "\r" && next === "\n") i++;
        row.push(cell);
        if (row.length > 1 || row[0] !== "") emit(row);
        row = [];
        cell = "";
        continue;
      }

      cell += ch;
    }

    if (i < len && now() - sliceStart >= budgetMs) {
      if (onProgress) onProgress(i / len);
      await yieldNow();
      sliceStart = now();
    }
  }

  row.push(cell);
  if (row.length > 1 || row[0] !== "") emit(row);
  if (onProgress) onProgress(1);
}

// পর্দার মাঝখানে ছোট প্রগ্রেস বক্স (DOM না থাকলে null)
export function createProgressOverlay() {
  if (typeof document === "undefined" || !document.body) return null;
  const box = document.createElement("div");
  box.setAttribute("role", "status");
  box.style.cssText =
    "position:fixed;left:50%;top:84px;transform:translateX(-50%);z-index:100000;min-width:340px;" +
    "padding:14px 18px;border-radius:12px;background:#0b3d0b;color:#fff;" +
    "font:600 14px Inter,system-ui,sans-serif;box-shadow:0 8px 24px rgba(0,0,0,.35)";
  const label = document.createElement("div");
  const track = document.createElement("div");
  track.style.cssText =
    "margin-top:8px;height:8px;border-radius:6px;background:rgba(255,255,255,.25);overflow:hidden";
  const bar = document.createElement("div");
  bar.style.cssText = "height:100%;width:0%;background:#ffd24d";
  track.appendChild(bar);
  box.appendChild(label);
  box.appendChild(track);
  document.body.appendChild(box);
  return {
    update(text, percent) {
      label.textContent = text;
      bar.style.width = Math.max(0, Math.min(100, percent)) + "%";
    },
    close(delayMs = 0) {
      setTimeout(() => box.remove(), delayMs);
    },
  };
}
