# ALIMXL — Formula Function Changelog

Goal: implement the 52 functions that returned #NAME? (from docs/results/2-function-coverage.csv, as of 2026-12-12).
Branch: add-52-functions

## Step 2 — Complex numbers and Bessel (2026-12-12) — DONE
- New file: lib/formula-advanced-6.mjs (16 functions).
- Functions: COMPLEX, IMABS, IMAGINARY, IMARGUMENT, IMCONJUGATE, IMDIV, IMEXP, IMLN, IMPOWER, IMPRODUCT, IMREAL, IMSQRT, IMSUB, IMSUM, BESSELI, BESSELJ.
- lib/formula-advanced-registry.mjs: added ENGINEERING_FUNCTIONS and ENGINEERING_FUNCTION_NAMES (kept separate from ADVANCED_FUNCTIONS; tests in tests/formula-core.advanced.test.mjs expect exactly 27 there).
- Tests: tests/formula-advanced.complex.test.mjs (7 tests). Full suite: 468 pass, 0 fail.
- Known limits: range arguments collapse to the first cell (e.g. IMSUM(A1:A5) uses A1 only). Bessel values use a numerical integral and match SciPy to 1e-12; Microsoft's documented BESSELJ(1.9,2)=0.329925829 differs in the 7th decimal.

## Verification before this work (2026-12-12)
- 40 of the 92 functions were already recognised and verified against known values (20 + 23 checks).
- Remaining after Step 2: 36 return #NAME?.

## Still missing (36)
AREAS ASC BAHTTEXT BYCOL BYROW CELL DBCS ENCODEURL EUROCONVERT FILTERXML FINDB GETPIVOTDATA GROUPBY IMAGE INFO ISOMITTED JIS LAMBDA LEFTB LENB MAKEARRAY MAP MIDB PERCENTOF PHONETIC PIVOTBY REDUCE REPLACEB RIGHTB SCAN SEARCHB SHEET TBILLPRICE TRIMRANGE VDB WEBSERVICE

## Plan for remaining steps
3. Byte-based text (13): ASC, BAHTTEXT, DBCS, ENCODEURL, FINDB, JIS, LEFTB, LENB, MIDB, PHONETIC, REPLACEB, RIGHTB, SEARCHB
4. Financial and info (10): TBILLPRICE, VDB, EUROCONVERT, AREAS, CELL, INFO, SHEET, IMAGE, PERCENTOF, TRIMRANGE
5. Pivot / web / XML (5): GETPIVOTDATA, GROUPBY, PIVOTBY, WEBSERVICE, FILTERXML
6. Lambda family (8): LAMBDA, MAP, REDUCE, SCAN, BYCOL, BYROW, MAKEARRAY, ISOMITTED (needs parser changes in lib/formula-core.mjs)
7. Re-run: npm test, scripts/generate-result-sheets.mjs, scripts/production-check.mjs
