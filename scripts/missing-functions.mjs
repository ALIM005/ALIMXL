import { pathToFileURL } from "url";
import path from "path";
const ROOT = process.cwd();
const XL = "CEILING.PRECISE FLOOR.PRECISE ISO.CEILING RTD BINOM.DIST.RANGE FORECAST.ETS.CONFINT FORECAST.ETS.SEASONALITY FORECAST.ETS.STAT STDEVPA ACCRINTM AMORDEGRC AMORLINC ODDFPRICE ODDFYIELD ODDLPRICE ODDLYIELD PRICEMAT TBILLEQ TBILLYIELD YIELDMAT BESSELK BESSELY IMCOS IMCOSH IMCOT IMCSC IMCSCH IMLOG10 IMLOG2 IMSEC IMSECH IMSIN IMSINH IMTAN CUBEKPIMEMBER CUBEMEMBER CUBEMEMBERPROPERTY CUBERANKEDMEMBER CUBESET CUBESETCOUNT CUBEVALUE CALL REGISTER.ID BETADIST LOGINV".split(" ");
const core = await import(pathToFileURL(path.join(ROOT, "lib/formula-core.mjs")).href);
const ctx = { getCell: () => 1, expandRange: () => [1, 2, 3], namedRanges: {}, sheets: {}, currentSheet: "Sheet1" };
const ev = (f) => { try { return String(core.evaluateFormulaCore(f, ctx)); } catch { return "THROW"; } };
const spill = new Set();
for (const [file, key] of [["lib/extra-functions.mjs", "EXTRA_SPILL_NAMES"], ["lib/formula-advanced-1.mjs", "ADVANCED_SPILL_NAMES"], ["lib/missing-features.mjs", "MISSING_SPILL_NAMES"]]) {
  try { const m = await import(pathToFileURL(path.join(ROOT, file)).href); (m[key] || []).forEach((n) => spill.add(n)); } catch {}
}
try { const m = await import(pathToFileURL(path.join(ROOT, "lib/spill-functions.mjs")).href); m.getSpillFunctionNames().forEach((n) => spill.add(n)); } catch {}
const registry = await import(pathToFileURL(path.join(ROOT, "lib/formula-advanced-registry.mjs")).href);
const registered = new Set([...registry.ADVANCED_FUNCTION_NAMES, ...registry.ENGINEERING_FUNCTION_NAMES]);
const missing = XL.filter((n) => ev(`=${n}(1)`) === "#NAME?" && !spill.has(n) && !registered.has(n));
console.log(`checked: ${XL.length} | still missing: ${missing.length}`);
console.log(missing.join("\n"));
