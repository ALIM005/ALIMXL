// scripts/generate-result-sheets.mjs
// Usage (repo root):  node scripts/generate-result-sheets.mjs [--run-tests] [--base=eed994e]
// Output: docs/results/*.csv, docs/STATUS.md, docs/results/ALIMXL-result-sheet.xlsx (if exceljs is installed)
import fs from "node:fs";
import path from "node:path";
import { execSync, spawnSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const ROOT = process.cwd();
const args = process.argv.slice(2);
const RUN_TESTS = args.includes("--run-tests");
const BASE = (args.find((a) => a.startsWith("--base=")) || "--base=eed994e").split("=")[1];
const OUT = path.join(ROOT, "docs", "results");
fs.mkdirSync(OUT, { recursive: true });

const sh = (c) => { try { return execSync(c, { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28, stdio: ["ignore", "pipe", "ignore"] }); } catch { return ""; } };
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const writeCsv = (name, head, rows) => fs.writeFileSync(path.join(OUT, name), "\ufeff" + [head, ...rows].map((r) => r.map(csvCell).join(",")).join("\n"));

const head = sh("git rev-parse --short HEAD").trim() || "unknown";
const headDate = sh("git log -1 --format=%cd --date=iso").trim();
const dirty = sh("git status --porcelain").trim() ? "হ্যাঁ (uncommitted পরিবর্তন আছে)" : "না";

// --- menu actions ---
const casesOf = (src) => {
  const a = src.indexOf("switch (action)");
  const b = src.indexOf("Action Triggered");
  if (a < 0 || b < 0) return { bodies: {}, ids: [] };
  const seg = src.slice(a, b);
  const parts = seg.split(/\n\s*case "/).slice(1);
  const bodies = {};
  for (const p of parts) { const id = p.split('"')[0]; bodies[id] = p; }
  return { bodies, ids: Object.keys(bodies) };
};
const page = read("app/page.tsx");
const cur = casesOf(page);
const baseSrc = sh(`git show ${BASE}:app/page.tsx`);
const baseIds = new Set(baseSrc ? casesOf(baseSrc).ids : []);
const classify = (id) => {
  const v = cur.bodies[id].replace(/\s+/g, " ");
  const body = v.includes('":') ? v.split('":').slice(1).join('":') : v;
  const toastOnly = body.length < 420 && /showToast/.test(body) && !/set[A-Z]\w+\(|requestPrompt|open[A-Z]/.test(body);
  if (toastOnly) return "Notice only (no feature action)";
  if (/requestPrompt|set\w*(Open|Dialog|Show|Visible|Panel|Sidebar)\w*\(|open\w+Dialog|setActiveDialog/.test(body)) return "Opens dialog/panel/toggle (UI)";
  return "Performs action in code";
};
const menuRows = cur.ids.sort().map((id) => {
  const isNew = baseIds.size ? !baseIds.has(id) : false;
  return [id, baseIds.size ? (isNew ? "নতুন" : "আগে ছিল") : "base অজানা", isNew || !baseIds.size ? classify(id) : "-", "B"];
});
writeCsv("3-menu-actions.csv", ["Action ID", "যোগ হয়েছে", "শ্রেণি (হিউরিস্টিক)", "স্তর"], menuRows);
const newIds = cur.ids.filter((id) => baseIds.size && !baseIds.has(id));

// --- plans.ts ---
const plans = read("lib/plans.ts").split("\n").filter((l) => !l.trim().startsWith("//"));
const readyTrue = plans.filter((l) => /^\s+ready: true,/.test(l)).length;
const readyFalse = plans.filter((l) => /^\s+ready: false,/.test(l)).length;

// --- formula coverage ---
const NAMES = ["ABS", "ACCRINT", "ACOS", "ACOSH", "ACOT", "ACOTH", "ADDRESS", "AGGREGATE", "AND", "AREAS", "ARRAYTOTEXT", "ASC", "ASIN", "ASINH", "ATAN", "ATAN2", "ATANH", "AVEDEV", "AVERAGE", "AVERAGEA", "AVERAGEIF", "AVERAGEIFS", "BAHTTEXT", "BANGLADATE", "BASE", "BESSELI", "BESSELJ", "BETA.DIST", "BETA.INV", "BETAINV", "BIN2DEC", "BIN2HEX", "BIN2OCT", "BINOM.DIST", "BINOM.INV", "BINOMDIST", "BITAND", "BITLSHIFT", "BITOR", "BITRSHIFT", "BITXOR", "BYCOL", "BYROW", "CEILING", "CEILING.MATH", "CELL", "CHAR", "CHIDIST", "CHIINV", "CHISQ.DIST", "CHISQ.DIST.RT", "CHISQ.INV", "CHISQ.TEST", "CHITEST", "CHOOSE", "CHOOSECOLS", "CHOOSEROWS", "CLEAN", "CODE", "COLUMN", "COLUMNS", "COMBIN", "COMBINA", "COMPLEX", "CONCAT", "CONCATENATE", "CONFIDENCE", "CONFIDENCE.NORM", "CONFIDENCE.T", "CONVERT", "CORREL", "COS", "COSH", "COT", "COUNT", "COUNTA", "COUNTBLANK", "COUNTIF", "COUNTIFS", "COVAR", "COVARIANCE.P", "COVARIANCE.S", "CRITBINOM", "CUMIPMT", "CUMPRINC", "DATE", "DATEDIF", "DATEVALUE", "DAVERAGE", "DAY", "DAYS", "DAYS360", "DB", "DBCS", "DCOUNT", "DCOUNTA", "DDB", "DEC2BIN", "DEC2HEX", "DEC2OCT", "DEGREES", "DELTA", "DEVSQ", "DGET", "DMAX", "DMIN", "DOLLAR", "DOLLARDE", "DOLLARFR", "DPRODUCT", "DROP", "DSTDEV", "DSUM", "DURATION", "DVAR", "EDATE", "EFFECT", "ENCODEURL", "EOMONTH", "ERF", "ERF.PRECISE", "ERFC", "ERFC.PRECISE", "EUROCONVERT", "EVEN", "EXACT", "EXP", "EXPAND", "EXPON.DIST", "EXPONDIST", "F.DIST", "F.INV", "F.INV.RT", "F.TEST", "FACT", "FACTDOUBLE", "FALSE", "FDIST", "FILTER", "FILTERXML", "FIND", "FINDB", "FINV", "FISHER", "FISHERINV", "FIXED", "FLOOR", "FLOOR.MATH", "FORECAST", "FORECAST.ETS", "FORECAST.LINEAR", "FORMULATEXT", "FREQUENCY", "FTEST", "FV", "FVSCHEDULE", "GAMMA", "GAMMA.DIST", "GAMMA.INV", "GAMMADIST", "GAMMAINV", "GAMMALN", "GAUSS", "GCD", "GEOMEAN", "GESTEP", "GETPIVOTDATA", "GROUPBY", "GROWTH", "HARMEAN", "HEX2DEC", "HIJRIDATE", "HLOOKUP", "HOUR", "HSTACK", "HYPERLINK", "HYPGEOM.DIST", "HYPGEOMDIST", "IF", "IFERROR", "IFNA", "IFS", "IMABS", "IMAGE", "IMAGINARY", "IMARGUMENT", "IMCONJUGATE", "IMDIV", "IMEXP", "IMLN", "IMPOWER", "IMPRODUCT", "IMREAL", "IMSQRT", "IMSUB", "IMSUM", "INDEX", "INDIRECT", "INFO", "INT", "INTERCEPT", "IPMT", "IRR", "ISBLANK", "ISERR", "ISERROR", "ISEVEN", "ISFORMULA", "ISLOGICAL", "ISNA", "ISNONTEXT", "ISNUMBER", "ISODD", "ISOMITTED", "ISOWEEKNUM", "ISPMT", "ISREF", "ISTEXT", "JIS", "KURT", "LAMBDA", "LARGE", "LCM", "LEFT", "LEFTB", "LEN", "LENB", "LET", "LINEST", "LN", "LOG", "LOG10", "LOGEST", "LOGNORM.DIST", "LOGNORMDIST", "LOOKUP", "LOWER", "MAKEARRAY", "MAP", "MATCH", "MAX", "MAXA", "MAXIFS", "MDETERM", "MDURATION", "MEDIAN", "MID", "MIDB", "MIN", "MINA", "MINIFS", "MINUTE", "MINVERSE", "MIRR", "MMULT", "MOD", "MODE", "MODE.MULT", "MODE.SNGL", "MONTH", "MROUND", "MULTINOMIAL", "MUNIT", "N", "NA", "NEGBINOM.DIST", "NEGBINOMDIST", "NETWORKDAYS", "NETWORKDAYS.INTL", "NOMINAL", "NORM.DIST", "NORM.INV", "NORM.S.DIST", "NORM.S.INV", "NORMDIST", "NORMINV", "NORMSDIST", "NORMSINV", "NOT", "NOW", "NPER", "NPV", "NUMBERVALUE", "OCT2DEC", "ODD", "OFFSET", "OR", "PDURATION", "PEARSON", "PERCENTILE", "PERCENTILE.EXC", "PERCENTILE.INC", "PERCENTOF", "PERCENTRANK", "PERCENTRANK.INC", "PERMUT", "PERMUTATIONA", "PHI", "PHONETIC", "PI", "PIVOTBY", "PMT", "POISSON", "POISSON.DIST", "POWER", "PPMT", "PRICE", "PROB", "PRODUCT", "PROPER", "PV", "QUARTILE", "QUARTILE.EXC", "QUARTILE.INC", "QUOTIENT", "RADIANS", "RAND", "RANDARRAY", "RANDBETWEEN", "RANK", "RANK.AVG", "RANK.EQ", "RATE", "REDUCE", "REPLACE", "REPLACEB", "REPT", "RIGHT", "RIGHTB", "ROMAN", "ROUND", "ROUNDDOWN", "ROUNDUP", "ROW", "ROWS", "RRI", "RSQ", "SCAN", "SEARCH", "SEARCHB", "SEC", "SECOND", "SEQUENCE", "SERIESSUM", "SHEET", "SHEETS", "SIGN", "SIN", "SINH", "SKEW", "SKEW.P", "SLN", "SLOPE", "SMALL", "SORT", "SORTBY", "SQRT", "SQRTPI", "STANDARDIZE", "STDEV", "STDEV.P", "STDEV.S", "STDEVA", "STDEVP", "STEYX", "SUBSTITUTE", "SUBTOTAL", "SUM", "SUMIF", "SUMIFS", "SUMPRODUCT", "SUMSQ", "SUMX2MY2", "SUMX2PY2", "SUMXMY2", "SWITCH", "SYD", "T", "T.DIST", "T.DIST.2T", "T.DIST.RT", "T.INV", "T.INV.2T", "T.TEST", "TAKAWORDS", "TAKE", "TAN", "TANH", "TBILLPRICE", "TDIST", "TEXT", "TEXTAFTER", "TEXTBEFORE", "TEXTJOIN", "TEXTSPLIT", "TIME", "TIMEVALUE", "TINV", "TOCOL", "TODAY", "TOROW", "TRANSPOSE", "TREND", "TRIM", "TRIMMEAN", "TRIMRANGE", "TRUE", "TRUNC", "TTEST", "TYPE", "UNICHAR", "UNICODE", "UNIQUE", "UPPER", "VALUE", "VALUETOTEXT", "VAR", "VAR.P", "VAR.S", "VARA", "VARP", "VARPA", "VDB", "VLOOKUP", "VSTACK", "WEBSERVICE", "WEEKDAY", "WEEKNUM", "WEIBULL", "WEIBULL.DIST", "WORKDAY", "WORKDAY.INTL", "WRAPCOLS", "WRAPROWS", "XIRR", "XLOOKUP", "XMATCH", "XNPV", "XOR", "YEAR", "YEARFRAC", "YIELD", "Z.TEST", "ZTEST"];
const core = await import(pathToFileURL(path.join(ROOT, "lib/formula-core.mjs")).href);
const ctx = { getCell: () => 1, expandRange: () => [1, 2, 3], namedRanges: { MyR: "A1:A3" }, sheets: {}, currentSheet: "Sheet1" };
const ev = (f) => { try { return String(core.evaluateFormulaCore(f, ctx)); } catch (e) { return "THROW"; } };
const spill = new Set();
for (const [file, key] of [["lib/extra-functions.mjs", "EXTRA_SPILL_NAMES"], ["lib/formula-advanced-1.mjs", "ADVANCED_SPILL_NAMES"], ["lib/missing-features.mjs", "MISSING_SPILL_NAMES"]]) {
  try { const m = await import(pathToFileURL(path.join(ROOT, file)).href); (m[key] || []).forEach((n) => spill.add(n)); } catch {}
}
try { const m = await import(pathToFileURL(path.join(ROOT, "lib/spill-functions.mjs")).href); m.getSpillFunctionNames().forEach((n) => spill.add(n)); } catch {}
const missing = NAMES.filter((n) => ev(`=${n}(1)`) === "#NAME?");
const trulyMissing = missing.filter((n) => !spill.has(n));
writeCsv("2-function-coverage.csv", ["ফাংশন", "অবস্থা", "স্তর"], missing.sort().map((n) => [n, spill.has(n) ? "স্পিল ইঞ্জিনে আছে" : "ইঞ্জিনে নেই (#NAME?)", "A"]));
const namedRangeResult = ev("=SUM(MyR)");

// --- tests ---
const testsDir = path.join(ROOT, "tests");
const testRows = fs.readdirSync(testsDir).filter((f) => f.endsWith(".mjs")).sort().map((f) => {
  const n = (fs.readFileSync(path.join(testsDir, f), "utf8").match(/^\s*(?:test|it)(?:\.todo)?\(/gm) || []).length;
  return [f, n];
});
const declared = testRows.reduce((s, r) => s + r[1], 0);
let runSummary = "চালানো হয়নি (--run-tests দিন)";
if (RUN_TESTS) {
  const r = spawnSync(process.execPath, ["--test", "--test-reporter=tap"], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 29 });
  const out = (r.stdout || "") + "\n" + (r.stderr || "");
  fs.writeFileSync(path.join(OUT, "4-test-raw.txt"), out);
  const g = (k) => (out.match(new RegExp(`^(?:#|ℹ) ${k} (\\d+)`, "m")) || [])[1] ?? "?";
  runSummary = `tests ${g("tests")}, pass ${g("pass")}, fail ${g("fail")}, todo ${g("todo")}` + (r.error ? ` (সমস্যা: ${r.error.message})` : "");
  const failed = [...out.matchAll(/^not ok \d+ - (.+)$/gm)].map((m) => m[1].slice(0, 160)).filter((n) => !n.includes("# TODO"));
  fs.writeFileSync(path.join(OUT, "4-test-run.txt"), `commit ${head}\n${runSummary}\n\nFailed:\n${failed.join("\n")}\n`);
}

writeCsv("4-tests.csv", ["ফাইল", "declared টেস্ট"], [...testRows, ["মোট", declared]]);

// --- grep facts ---
const mf = read("lib/missing-features.mjs");
const feat = ["Slicer", "createTable", "advancedFilter", "waterfall", "funnel", "treemap", "pareto", "trendline", "injectCharts"];
const featRows = feat.map((k) => [k, (mf.match(new RegExp(k, "gi")) || []).length, (page.match(new RegExp(k, "gi")) || []).length]);
const odsInPage = (page.match(/\.ods|\bODS\b/g) || []).length;
const tempScripts = ["apply-file-menu-fix.mjs", "fix-lint-all.mjs", "fix-mailto.mjs", "fix-ts-export.mjs"].filter((f) => fs.existsSync(path.join(ROOT, f)));
const pageLines = page.split("\n").length;
const testsTouchPage = sh("git grep -l \"page.tsx\" -- tests").trim();

// --- manual log (never overwritten) ---
const manualFile = path.join(ROOT, "docs", "manual-test-log.csv");
if (!fs.existsSync(manualFile)) {
  fs.mkdirSync(path.dirname(manualFile), { recursive: true });
  const rows = (newIds.length ? newIds : cur.ids).sort().map((id) => [id, classify(id), "", "", "", "", ""]);
  fs.writeFileSync(manualFile, "\ufeff" + [["Action ID", "কোড-শ্রেণি", "ফল (pass/fail/untested)", "তারিখ", "ব্রাউজার", "পরীক্ষক", "নোট"], ...rows].map((r) => r.map(csvCell).join(",")).join("\n"));
}
const parseCsv = (t) => t.replace(/^\ufeff/, "").split(/\r?\n/).filter(Boolean).map((l) => (l.match(/("([^"]|"")*"|[^,]*)(,|$)/g) || []).map((c) => c.replace(/,$/, "").replace(/^"|"$/g, "").replace(/""/g, '"')).slice(0, 7));
const manual = parseCsv(fs.readFileSync(manualFile, "utf8")).slice(1);
const cnt = (v) => manual.filter((r) => (r[2] || "").trim().toLowerCase() === v).length;
const mPass = cnt("pass"), mFail = cnt("fail");
const mDone = mPass + mFail;
const mPct = mDone ? ((mPass / mDone) * 100).toFixed(1) + "%" : "রেকর্ড নেই";

// --- STATUS.md ---
const md = `# ALIMXL — যাচাই অবস্থা

- কমিট: \`${head}\` (${headDate}); uncommitted পরিবর্তন: ${dirty}
- প্রমাণ-স্তর: A = কোড/কমান্ড চালিয়ে, B = হিউরিস্টিক, C = মালিকের দাবি, D = অযাচাই
- এই ফাইল \`node scripts/generate-result-sheets.mjs\` দিয়ে তৈরি। হাতে সম্পাদনা করবেন না।

## কোড থেকে যাচাই (A)
- মেনু action: ${cur.ids.length}টি (base \`${BASE}\`-এ ${baseIds.size}টি, নতুন ${newIds.length}টি)
- plans.ts: ready true ${readyTrue}, false ${readyFalse}
- =SUM(MyR) (নামকৃত রেঞ্জ ফর্মুলায়): ${namedRangeResult}
- ${NAMES.length}টি নামের তালিকায় ইঞ্জিনে অনুপস্থিত: ${trulyMissing.length}টি (স্পিল ইঞ্জিনে আছে: ${missing.length - trulyMissing.length}টি)
- ODS-এর উল্লেখ page.tsx-এ: ${odsInPage}
- page.tsx: ${pageLines} লাইন; page.tsx উল্লেখ করা টেস্ট: ${testsTouchPage ? testsTouchPage.split("\n").length + "টি ফাইল" : "নেই"}
- রুটে অস্থায়ী স্ক্রিপ্ট: ${tempScripts.length ? tempScripts.join(", ") : "নেই"}
- declared টেস্ট (স্ট্যাটিক গণনা): ${declared}; টেস্ট চালানো: ${runSummary}

## ইঞ্জিনে আছে, page.tsx-এ নেই (সংখ্যা: missing-features / page.tsx)
${featRows.map((r) => `- ${r[0]}: ${r[1]} / ${r[2]}`).join("\n")}

## ম্যানুয়াল পরীক্ষা (docs/manual-test-log.csv)
- পাস ${mPass}, ফেল ${mFail}, মোট সারি ${manual.length}; পাস-হার (পরীক্ষিতদের মধ্যে): ${mPct}
- ফাঁকা সারি = অপরীক্ষিত। মালিকের ৯০–৯৫% দাবি তখনই সংখ্যায় আসবে যখন লগ ভরা হবে।

## যাচাই হয়নি
- ব্রাউজারে আচরণ, পারফরম্যান্স, XLSX রাউন্ড-ট্রিপ (exceljs দরকার), স্কোর ও অন্য সফটওয়্যারের সাথে তুলনা।
`;
fs.writeFileSync(path.join(ROOT, "docs", "STATUS.md"), md);

// --- XLSX (optional) ---
try {
  const ExcelJS = (await import("exceljs")).default;
  const wb = new ExcelJS.Workbook();
  const addSheet = (name, headRow, rows, widths) => {
    const ws = wb.addWorksheet(name);
    ws.addRow(headRow).eachCell((c) => { c.font = { bold: true, color: { argb: "FFFFFFFF" } }; c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0B5D1E" } }; });
    rows.forEach((r) => ws.addRow(r));
    widths.forEach((w, i) => (ws.getColumn(i + 1).width = w));
    ws.eachRow((row) => row.eachCell((c) => (c.alignment = { wrapText: true, vertical: "top" })));
    ws.views = [{ state: "frozen", ySplit: 1 }];
  };
  addSheet("0 সারাংশ", ["বিষয়", "মান", "স্তর"], [
    ["কমিট", `${head} (${headDate})`, "A"], ["মেনু action", cur.ids.length, "A"], ["নতুন action (base " + BASE + ")", newIds.length, "A"],
    ["ready true / false", `${readyTrue} / ${readyFalse}`, "A"], ["=SUM(MyR)", namedRangeResult, "A"],
    ["ইঞ্জিনে অনুপস্থিত ফাংশন (আমার তালিকায়)", trulyMissing.length, "A"], ["declared টেস্ট", declared, "B"], ["টেস্ট চালানো", runSummary, "A"],
    ["ম্যানুয়াল পাস-হার", `${mPct} (পাস ${mPass}, ফেল ${mFail}, মোট ${manual.length})`, "C → লগ ভরলে A"],
  ], [44, 60, 16]);
  addSheet("2 ফাংশন", ["ফাংশন", "অবস্থা", "স্তর"], missing.sort().map((n) => [n, spill.has(n) ? "স্পিল ইঞ্জিনে আছে" : "ইঞ্জিনে নেই (#NAME?)", "A"]), [26, 40, 8]);
  addSheet("3 মেনু action", ["Action ID", "যোগ হয়েছে", "শ্রেণি", "স্তর"], menuRows, [34, 16, 42, 8]);
  addSheet("4 টেস্ট", ["ফাইল", "declared"], [...testRows, ["মোট", declared]], [44, 14]);
  addSheet("5 ম্যানুয়াল লগ", ["Action ID", "কোড-শ্রেণি", "ফল", "তারিখ", "ব্রাউজার", "পরীক্ষক", "নোট"], manual, [34, 34, 22, 12, 14, 14, 40]);
  await wb.xlsx.writeFile(path.join(OUT, "ALIMXL-result-sheet.xlsx"));
  console.log("XLSX তৈরি হয়েছে");
} catch (e) {
  console.log("exceljs পাওয়া যায়নি (npm ci চালান); শুধু CSV ও STATUS.md তৈরি হয়েছে।");
}
console.log(`সম্পন্ন। কমিট ${head}। docs/STATUS.md ও docs/results/ দেখুন।`);
