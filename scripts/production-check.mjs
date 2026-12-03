// scripts/production-check.mjs
// Usage (repo root): node scripts/production-check.mjs [--build] [--audit] [--static-only]
import fs from "node:fs";
import path from "node:path";
import { execSync, spawnSync } from "node:child_process";

const ROOT = process.cwd();
const A = process.argv.slice(2);
const DO_BUILD = A.includes("--build"), DO_AUDIT = A.includes("--audit"), STATIC_ONLY = A.includes("--static-only");
const OUT = path.join(ROOT, "docs", "results");
fs.mkdirSync(OUT, { recursive: true });
const sh = (c) => { try { return execSync(c, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; } };
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const toCsv = (rows) => "\ufeff" + rows.map((r) => r.map(csvCell).join(",")).join("\n");
const head = sh("git rev-parse --short HEAD").trim() || "unknown";
const gates = [];
const add = (id, group, name, status, detail, blocker = true) => gates.push({ id, group, name, status, detail, blocker });

const run = (cmd, timeoutMs = 20 * 60 * 1000) => {
  const t0 = Date.now();
  const r = spawnSync(cmd, { cwd: ROOT, encoding: "utf8", shell: true, maxBuffer: 1 << 29, timeout: timeoutMs });
  const out = (r.stdout || "") + "\n" + (r.stderr || "");
  return { code: r.status, out, secs: ((Date.now() - t0) / 1000).toFixed(0), err: r.error };
};

if (STATIC_ONLY) {
  for (const [id, n] of [["A1", "TypeScript typecheck"], ["A2", "ESLint (সতর্কতা সহ)"], ["A3", "স্বয়ংক্রিয় টেস্ট"]]) add(id, "A. কমান্ড", n, "SKIP", "--static-only দেওয়া হয়েছে; চালানো হয়নি");
} else {
  let r = run("npm run typecheck");
  add("A1", "A. কমান্ড", "TypeScript typecheck (tsc --noEmit)", r.code === 0 ? "PASS" : "FAIL", r.code === 0 ? `ত্রুটি ০ (${r.secs}s)` : `exit ${r.code}; প্রথম ত্রুটি: ${(r.out.match(/error TS\d+.*/) || ["দেখুন docs/results/log-typecheck.txt"])[0].slice(0, 200)}`);
  fs.writeFileSync(path.join(OUT, "log-typecheck.txt"), r.out);
  r = run("npm run lint");
  const m = r.out.match(/(\d+) problems? \((\d+) errors?, (\d+) warnings?\)/);
  const errs = m ? +m[2] : r.code === 0 ? 0 : -1, warns = m ? +m[3] : 0;
  add("A2", "A. কমান্ড", "ESLint ত্রুটি", errs === 0 ? "PASS" : "FAIL", errs === 0 ? "ত্রুটি ০" : errs < 0 ? "লিন্ট চালানো যায়নি" : `${errs}টি ত্রুটি`);
  add("A2w", "A. কমান্ড", "ESLint সতর্কতা (warnings)", warns === 0 ? "PASS" : "WARN", `${warns}টি সতর্কতা (শূন্য না হওয়া পর্যন্ত WARN)`, false);
  fs.writeFileSync(path.join(OUT, "log-lint.txt"), r.out);
  r = run("node --test --test-reporter=tap");
  const g = (k) => (r.out.match(new RegExp(`^(?:#|ℹ) ${k} (\\d+)`, "m")) || [])[1] ?? "?";
  add("A3", "A. কমান্ড", "স্বয়ংক্রিয় টেস্ট", g("fail") === "0" && g("tests") !== "?" ? "PASS" : "FAIL", `tests ${g("tests")}, pass ${g("pass")}, fail ${g("fail")}, todo ${g("todo")} (${r.secs}s)`);
  fs.writeFileSync(path.join(OUT, "log-tests.txt"), r.out);
}
if (DO_BUILD && !STATIC_ONLY) {
  const r = run("npm run build");
  add("A4", "A. কমান্ড", "Production build (next build)", r.code === 0 ? "PASS" : "FAIL", r.code === 0 ? `সফল (${r.secs}s)` : `exit ${r.code}; docs/results/log-build.txt দেখুন`);
  fs.writeFileSync(path.join(OUT, "log-build.txt"), r.out);
} else add("A4", "A. কমান্ড", "Production build (next build)", "SKIP", "--build দিয়ে চালান (public/sw.js পরিবর্তন করতে পারে)");
if (DO_AUDIT && !STATIC_ONLY) {
  const r = run("npm audit --omit=dev --json", 120000);
  try { const j = JSON.parse(r.out.slice(r.out.indexOf("{"))); const v = j.metadata?.vulnerabilities || {}; const bad = (v.high || 0) + (v.critical || 0);
    add("A5", "A. কমান্ড", "npm audit (production নির্ভরতা)", bad === 0 ? "PASS" : "FAIL", `critical ${v.critical || 0}, high ${v.high || 0}, moderate ${v.moderate || 0}, low ${v.low || 0}`); }
  catch { add("A5", "A. কমান্ড", "npm audit", "WARN", "ফল পড়া যায়নি (ইন্টারনেট লাগে)", false); }
} else add("A5", "A. কমান্ড", "npm audit (production নির্ভরতা)", "SKIP", "--audit দিয়ে চালান (ইন্টারনেট লাগে)");

const tracked = sh("git ls-files").split("\n").filter(Boolean);
const textFiles = tracked.filter((f) => /\.(ts|tsx|js|mjs|json|md|sql|css|txt)$/.test(f) && !/package-lock|\.tsbuildinfo|docs\/results|formula-engine-extracted/.test(f));
const readSafe = (f) => { try { return fs.readFileSync(path.join(ROOT, f), "utf8"); } catch { return ""; } };

const dirty = sh("git status --porcelain").trim().split("\n").filter(Boolean).filter((l) => !l.includes(" docs/"));
add("B1", "B. রিপোজিটরি", "কাজের ফোল্ডার পরিষ্কার (সব কমিট করা)", dirty.length === 0 ? "PASS" : "FAIL", dirty.length === 0 ? "uncommitted পরিবর্তন নেই" : `${dirty.length}টি ফাইল uncommitted: ${dirty.slice(0, 5).join("; ")}`);
const temp = ["apply-file-menu-fix.mjs", "fix-lint-all.mjs", "fix-mailto.mjs", "fix-ts-export.mjs"].filter((f) => tracked.includes(f));
add("B2", "B. রিপোজিটরি", "অস্থায়ী স্ক্রিপ্ট রুটে নেই", temp.length === 0 ? "PASS" : "FAIL", temp.length ? temp.join(", ") : "নেই", false);
const junk = tracked.filter((f) => /\.(bak|orig|rej|tmp|log)$|\.bak-/.test(f));
add("B3", "B. রিপোজিটরি", "ব্যাকআপ/অবাঞ্ছিত ফাইল ট্র্যাক হচ্ছে না", junk.length === 0 ? "PASS" : "FAIL", junk.length ? junk.slice(0, 8).join(", ") : "নেই", false);
const envTracked = tracked.filter((f) => /(^|\/)\.env(\.|$)/.test(f) && !/\.example$|\.sample$/.test(f));
add("B4", "B. নিরাপত্তা", ".env ফাইল git-এ ট্র্যাক হচ্ছে না", envTracked.length === 0 ? "PASS" : "FAIL", envTracked.length ? envTracked.join(", ") : "নেই");
const secretPats = [[/-----BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY-----/, "private key"], [/AKIA[0-9A-Z]{16}/, "AWS key"], [/\bsk_(live|test)_[0-9a-zA-Z]{16,}/, "Stripe key"], [/\bsk-[A-Za-z0-9]{32,}/, "API key (sk-)"], [/eyJ[A-Za-z0-9_-]{20,}\.eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/, "JWT টোকেন"], [/(service_role|SERVICE_ROLE_KEY)\s*[:=]\s*["'][^"']{20,}/, "service role key"], [/(password|passwd|secret)\s*[:=]\s*["'][^"'\s]{8,}["']/i, "হার্ডকোড পাসওয়ার্ড/সিক্রেট"]];
const hits = [];
for (const f of textFiles) { const t = readSafe(f); for (const [re, label] of secretPats) if (re.test(t)) hits.push(`${f} (${label})`); }
add("B5", "B. নিরাপত্তা", "সোর্সে গোপন কী/টোকেন নেই (প্যাটার্ন স্ক্যান)", hits.length === 0 ? "PASS" : "FAIL", hits.length ? hits.slice(0, 8).join("; ") : "প্যাটার্ন মেলেনি (নিশ্চয়তা নয়, শুধু সাধারণ প্যাটার্ন)");
const clientFiles = tracked.filter((f) => /^(app|components)\/.*\.(tsx|ts)$/.test(f) && !/\/api\//.test(f));
const svc = clientFiles.filter((f) => /SUPABASE_SERVICE_ROLE|service_role/i.test(readSafe(f)));
add("B6", "B. নিরাপত্তা", "ক্লায়েন্ট কোডে service-role উল্লেখ নেই", svc.length === 0 ? "PASS" : "FAIL", svc.length ? svc.join(", ") : "নেই");

const page = readSafe("app/page.tsx");
const sw = page.indexOf("switch (action)"), df = page.indexOf("Action Triggered");
const body = sw >= 0 && df > sw ? page.slice(sw, df) : "";
const caseIds = new Set([...body.matchAll(/case "([^"]+)"/g)].map((m) => m[1]));
const menuIds = new Set([...page.matchAll(/(?:action|onAction|handleMenuAction)\(?\s*[:=]?\s*"([A-Z0-9_]{3,})"/g)].map((m) => m[1]));
const noCase = [...menuIds].filter((x) => !caseIds.has(x));
add("B7", "C. ফিচার", "প্রতিটি মেনু বোতামের case আছে", noCase.length === 0 && menuIds.size > 0 ? "PASS" : "FAIL", `${menuIds.size}টি action, case-ছাড়া ${noCase.length}টি ${noCase.slice(0, 6).join(", ")}`);
const parts = body.split(/\n\s*case "/).slice(1);
const notices = parts.filter((p) => { const v = p.replace(/\s+/g, " "); return v.length < 420 && /showToast/.test(v) && !/set[A-Z]\w+\(|requestPrompt|open[A-Z]/.test(v); }).map((p) => p.split('"')[0]);
add("B8", "C. ফিচার", "'এই সংস্করণে নেই' নোটিশ-সর্বস্ব বোতাম (জানা অসম্পূর্ণ ফিচার)", notices.length === 0 ? "PASS" : "WARN", `${notices.length}টি: ${notices.slice(0, 40).join(", ")}`, false);
const plans = readSafe("lib/plans.ts").split("\n").filter((l) => !l.trim().startsWith("//"));
const rf = plans.filter((l) => /^\s+ready: false,/.test(l)).length, rt = plans.filter((l) => /^\s+ready: true,/.test(l)).length;
add("B9", "C. ফিচার", "পেইড ফিচার: ready:false বিক্রয়/Upgrade পেজে দেখানো হচ্ছে না", "WARN", `ready true ${rt}, false ${rf}। হাতে যাচাই করুন কোনো false ফিচার UpgradeDialog/Settings-এ আসছে কি না`, false);
const imports = [...page.matchAll(/from "(\.\.\/lib\/[^"]+)"/g)].map((m) => m[1]);
const missingImp = imports.filter((i) => !["", ".ts", ".tsx", ".mjs", ".js"].some((e) => fs.existsSync(path.join(ROOT, "app", i + e))));
add("B10", "D. কোড মান", "page.tsx-এর সব lib import ফাইল আছে", missingImp.length === 0 ? "PASS" : "FAIL", missingImp.length ? missingImp.join(", ") : `${imports.length}টি import ঠিক`);
const code = tracked.filter((f) => /^(app|components|lib)\/.*\.(ts|tsx|mjs)$/.test(f));
let cl = 0, todo = 0, ign = 0, any = 0;
for (const f of code) { const t = readSafe(f); cl += (t.match(/console\.(log|debug)\(/g) || []).length; todo += (t.match(/\b(TODO|FIXME|HACK|XXX)\b/g) || []).length; ign += (t.match(/@ts-ignore|@ts-nocheck|eslint-disable/g) || []).length; any += (t.match(/:\s*any\b|as any\b/g) || []).length; }
add("B11", "D. কোড মান", "console.log/debug সংখ্যা", cl === 0 ? "PASS" : "WARN", `${cl}টি`, false);
add("B12", "D. কোড মান", "TODO/FIXME/HACK সংখ্যা", todo === 0 ? "PASS" : "WARN", `${todo}টি`, false);
add("B13", "D. কোড মান", "@ts-ignore / eslint-disable সংখ্যা", ign === 0 ? "PASS" : "WARN", `${ign}টি`, false);
add("B14", "D. কোড মান", "`any` টাইপ ব্যবহার", any === 0 ? "PASS" : "WARN", `${any}টি`, false);
const pl = page.split("\n").length;
const touch = sh('git grep -l "page.tsx" -- tests').trim();
add("B15", "D. কোড মান", "UI (page.tsx) স্বয়ংক্রিয় টেস্টে ঢাকা", "WARN", `${pl} লাইন; page.tsx-নির্ভর টেস্ট ফাইল ${touch ? touch.split("\n").length : 0}টি — UI আচরণ ম্যানুয়াল/ব্রাউজার টেস্ট ছাড়া অযাচাই`, false);
for (const f of ["public/sw.js", "app/manifest.ts", "app/robots.ts", "app/sitemap.ts", "README.md", "package-lock.json"]) add("B16", "E. ডিপ্লয়", `ফাইল আছে: ${f}`, fs.existsSync(path.join(ROOT, f)) ? "PASS" : "FAIL", fs.existsSync(path.join(ROOT, f)) ? "আছে" : "নেই", false);
const swt = readSafe("public/sw.js");
add("B17", "E. ডিপ্লয়", "Service worker-এ APP_RELEASE আছে", /const APP_RELEASE = "/.test(swt) ? "PASS" : "FAIL", (swt.match(/const APP_RELEASE = "([^"]*)"/) || [])[1] ?? "পাওয়া যায়নি", false);
const lic = readSafe("lib/license-public-key.ts");
add("B18", "E. ডিপ্লয়", "লাইসেন্স পাবলিক কী ফাইলে আছে (প্রাইভেট নয়)", /PRIVATE/.test(lic) ? "FAIL" : "PASS", /PRIVATE/.test(lic) ? "PRIVATE শব্দ পাওয়া গেছে" : "প্রাইভেট কী নেই");

const mc = path.join(ROOT, "docs", "manual-production-checklist.csv");
if (!fs.existsSync(mc)) {
  const items = [
    ["নতুন ওয়ার্কবুক", "Blank Workbook তৈরি, সেলে লেখা, সেভ"], ["ফাইল", "Open/Save/Save As/Recent Files ঠিক কাজ করে"], ["ফাইল", "XLSX ইম্পোর্ট ও এক্সপোর্ট (ফরম্যাট, ফর্মুলা বজায় থাকে)"], ["ফাইল", "CSV ইম্পোর্ট ও এক্সপোর্ট"], ["ফাইল", "PDF/প্রিন্ট প্রিভিউ ও প্রিন্ট"],
    ["এডিট", "Undo/Redo, Copy/Cut/Paste, Paste Special"], ["এডিট", "Find & Replace"], ["ফর্মুলা", "SUM/IF/VLOOKUP/XLOOKUP/ফিল্টার সঠিক ফল"], ["ফর্মুলা", "ত্রুটি (#DIV/0!, #NAME?) সঠিক দেখায়"], ["ফর্মুলা", "বাংলা ফাংশন (TAKAWORDS ইত্যাদি)"],
    ["ফরম্যাট", "সংখ্যা/তারিখ/মুদ্রা ফরম্যাট, রং, বর্ডার"], ["ডেটা", "Sort, Filter, Remove Duplicates, Text to Columns"], ["ডেটা", "Data Validation ও Conditional Formatting"], ["চার্ট", "চার্ট তৈরি, সম্পাদনা, প্রিন্ট"],
    ["শিট", "শিট যোগ/মুছা/নাম বদল/কপি/Protect"], ["অফলাইন", "ইন্টারনেট বন্ধ করে অ্যাপ খোলা ও কাজ করা"], ["অফলাইন", "Recovery draft: ট্যাব বন্ধ করে পুনরুদ্ধার"], ["ব্যাকআপ", "Backup & Restore সঠিক"],
    ["অ্যাকাউন্ট", "Login/Logout/সেশন"], ["লাইসেন্স", "Pro ফিচার লক/আনলক, লাইসেন্স কী"], ["Photo Studio", "ছবি খোলা, সম্পাদনা, এক্সপোর্ট"], ["Help", "Help ডায়ালগ: যোগাযোগ, অভিযোগ, About"],
    ["ব্রাউজার", "Chrome-এ সব মূল কাজ"], ["ব্রাউজার", "Edge-এ সব মূল কাজ"], ["ব্রাউজার", "মোবাইল ব্রাউজারে মূল কাজ"], ["পারফরম্যান্স", "১০,০০০ সারির ডেটায় স্ক্রল/সর্ট/ফর্মুলা সচ্ছন্দ"], ["ভাষা", "বাংলা ইন্টারফেস/ইংরেজি, কোনো ভাঙা লেখা নেই"], ["নিরাপত্তা", "লগইন ছাড়া Pro API বন্ধ, অন্যের ডেটা দেখা যায় না"]];
  const rows = [["#", "এলাকা", "পরীক্ষা", "ফল (pass/fail)", "তারিখ", "ব্রাউজার", "পরীক্ষক", "নোট"], ...items.map((x, i) => [i + 1, x[0], x[1], "", "", "", "", ""])];
  fs.writeFileSync(mc, toCsv(rows));
}
const parse = (f) => fs.readFileSync(f, "utf8").replace(/^\ufeff/, "").split(/\r?\n/).filter(Boolean).slice(1).map((l) => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"')));
const tally = (rows, col) => { const c = { pass: 0, fail: 0, blank: 0 }; for (const r of rows) { const v = (r[col] || "").trim().toLowerCase(); if (v === "pass") c.pass++; else if (v === "fail") c.fail++; else c.blank++; } return c; };
const mcT = tally(parse(mc), 3);
add("M1", "F. ম্যানুয়াল", "ম্যানুয়াল চেকলিস্ট (docs/manual-production-checklist.csv)", mcT.fail === 0 && mcT.blank === 0 ? "PASS" : "FAIL", `pass ${mcT.pass}, fail ${mcT.fail}, অপরীক্ষিত ${mcT.blank}`);
const ml = path.join(ROOT, "docs", "manual-test-log.csv");
if (fs.existsSync(ml)) { const t = tally(parse(ml), 2); add("M2", "F. ম্যানুয়াল", "মেনু action লগ (docs/manual-test-log.csv)", t.fail === 0 && t.blank === 0 ? "PASS" : "FAIL", `pass ${t.pass}, fail ${t.fail}, অপরীক্ষিত ${t.blank}`); }
else add("M2", "F. ম্যানুয়াল", "মেনু action লগ", "FAIL", "docs/manual-test-log.csv নেই; generate-result-sheets চালান");

const blockers = gates.filter((g) => g.blocker && g.status !== "PASS");
const verdict = blockers.length === 0 ? "প্রস্তুত (সব বাধ্যতামূলক গেট পাস)" : "প্রস্তুত নয়";
const cnt = (s) => gates.filter((g) => g.status === s).length;
const icon = { PASS: "✅", FAIL: "❌", WARN: "⚠️", SKIP: "⏭️" };
const md = `# ALIMXL — Production প্রস্তুতি রিপোর্ট

- কমিট: \`${head}\` | ফল: **${verdict}**
- PASS ${cnt("PASS")}, FAIL ${cnt("FAIL")}, WARN ${cnt("WARN")}, SKIP ${cnt("SKIP")}
- এই রিপোর্ট \`node scripts/production-check.mjs [--build] [--audit]\` দিয়ে তৈরি; হাতে সম্পাদনা করবেন না।
- সীমা: স্বয়ংক্রিয় গেট কোড, টেস্ট ও সাধারণ নিরাপত্তা-প্যাটার্ন যাচাই করে। "১০০% ত্রুটিহীন" কোনো কমান্ড প্রমাণ করতে পারে না; ম্যানুয়াল গেট (F) পূরণ হওয়া পর্যন্ত রিপোর্ট "প্রস্তুত নয়" বলবে।

## বাধা (blockers)
${blockers.length ? blockers.map((g) => `- ${g.id} ${g.name}: ${g.status} — ${g.detail}`).join("\n") : "- নেই"}

## সব গেট
| # | গ্রুপ | যাচাই | ফল | বিবরণ |
|---|---|---|---|---|
${gates.map((g) => `| ${g.id} | ${g.group} | ${g.name} | ${icon[g.status]} ${g.status} | ${String(g.detail).replace(/\|/g, "/").slice(0, 300)} |`).join("\n")}
`;
fs.writeFileSync(path.join(ROOT, "docs", "PRODUCTION-READINESS.md"), md);
fs.writeFileSync(path.join(OUT, "production-gates.csv"), toCsv([["#", "গ্রুপ", "যাচাই", "ফল", "বাধ্যতামূলক", "বিবরণ"], ...gates.map((g) => [g.id, g.group, g.name, g.status, g.blocker ? "হ্যাঁ" : "না", g.detail])]));
try {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook(); const ws = wb.addWorksheet("Production গেট");
  ws.addRow(["#", "গ্রুপ", "যাচাই", "ফল", "বাধ্যতামূলক", "বিবরণ"]).eachCell((c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B5D1E" } }; });
  const col = { PASS: "FFC6EFCE", FAIL: "FFFFC7CE", WARN: "FFFFEB9C", SKIP: "FFD9D9D9" };
  for (const g of gates) { const row = ws.addRow([g.id, g.group, g.name, g.status, g.blocker ? "হ্যাঁ" : "না", g.detail]); row.getCell(4).fill = { type: "pattern", pattern: "solid", fgColor: { argb: col[g.status] } }; }
  [6, 22, 52, 10, 12, 90].forEach((w, i) => (ws.getColumn(i + 1).width = w));
  ws.eachRow((r) => r.eachCell((c) => (c.alignment = { wrapText: true, vertical: "top" }))); ws.views = [{ state: "frozen", ySplit: 1 }];
  await wb.xlsx.writeFile(path.join(OUT, "production-gates.xlsx")); console.log("XLSX তৈরি হয়েছে");
} catch { console.log("exceljs পাওয়া যায়নি; CSV ও MD তৈরি হয়েছে।"); }
console.log(`কমিট ${head} — ${verdict}। বাধা ${blockers.length}টি। docs/PRODUCTION-READINESS.md দেখুন।`);
