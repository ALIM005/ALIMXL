// CSV-কে ছোট ছোট খণ্ডে পার্স করে (ব্রাউজার জমে না) এবং প্রগ্রেস ওভারলে দেখায়।
// পার্সিংয়ের নিয়ম আগের importCsvText-এর সঙ্গে হুবহু এক: কোট, CR/LF/CRLF, ফাঁকা লাইন বাদ।

export async function parseCsvChunked(input, emit, options = {}) {
  const budgetMs = options.budgetMs ?? 30;
  const checkEvery = options.checkEvery ?? 100000;
  const onProgress = options.onProgress;
  const delimiter = options.delimiter ?? ",";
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

      if (ch === delimiter && !inQuotes) {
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
    "padding:14px 18px;border-radius:12px;background:#0b3d0b;color:#fff;white-space:pre-line;max-width:90vw;overflow-wrap:anywhere;" +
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
      if (bar._busyAnim) { bar._busyAnim.cancel(); bar._busyAnim = null; }
      bar.style.marginLeft = "0";
      bar.style.width = Math.max(0, Math.min(100, percent)) + "%";
    },
    busy(text) {
      label.textContent = text;
      if (!bar._busyAnim) {
        bar.style.width = "35%";
        bar._busyAnim = bar.animate(
          [{ marginLeft: "0%" }, { marginLeft: "65%" }],
          { duration: 900, direction: "alternate", iterations: Infinity, easing: "ease-in-out" }
        );
      }
    },
    close(delayMs = 0) {
      setTimeout(() => box.remove(), delayMs);
    },
  };
}

// ফাইলের প্রথম লাইন দেখে ডিলিমিটার অনুমান (ট্যাব, কমা, সেমিকোলন, পাইপ)। কোটের ভেতরের চিহ্ন গোনা হয় না।
export function detectDelimiter(text) {
  const sample = String(text).slice(0, 8192);
  const candidates = ["\t", ",", ";", "|"];
  const counts = new Map(candidates.map((c) => [c, 0]));
  let inQuotes = false;
  for (let i = 0; i < sample.length; i++) {
    const ch = sample[i];
    if (ch === '"') { inQuotes = !inQuotes; continue; }
    if (!inQuotes && (ch === "\n" || ch === "\r")) break;
    if (!inQuotes && counts.has(ch)) counts.set(ch, counts.get(ch) + 1);
  }
  let best = ",";
  let bestCount = 0;
  for (const c of candidates) {
    const n = counts.get(c);
    if (n > bestCount) { best = c; bestCount = n; }
  }
  return best;
}

// ছোট টেক্সট (Paste) পার্স: কোট-সচেতন, ফাঁকা সারি রাখে, শেষের একটি ফাঁকা লাইন বাদ দেয়।
// কোট শুধু ঘরের শুরুতে খুললে কোট ধরা হয় (Excel-এর মতো), মাঝখানের একক " সাধারণ অক্ষর।
export function parseDelimitedText(text, delimiter = "\t") {
  const input = String(text);
  const rows = [];
  let row = [];
  let cell = "";
  let inQuotes = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (inQuotes) {
      if (ch === '"') {
        if (input[i + 1] === '"') { cell += '"'; i++; }
        else inQuotes = false;
      } else {
        cell += ch;
      }
      continue;
    }
    if (ch === '"' && cell === "") { inQuotes = true; continue; }
    if (ch === delimiter) { row.push(cell); cell = ""; continue; }
    if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && input[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
      continue;
    }
    cell += ch;
  }
  if (cell !== "" || row.length > 0) { row.push(cell); rows.push(row); }
  return rows;
}
