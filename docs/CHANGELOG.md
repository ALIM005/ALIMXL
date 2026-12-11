# ALIMXL — Formula Function Changelog

Goal: implement the 52 functions that returned #NAME? (from docs/results/2-function-coverage.csv, as of 2026-12-12).
Branch: add-52-functions
Result: all 52 are now recognised by the engine (0 missing in docs/STATUS.md). Three of them are limited, see "Known limitations".

## Step 2 — Complex numbers and Bessel (2026-12-12) — DONE
- New file: lib/formula-advanced-6.mjs (16 functions).
- Functions: COMPLEX, IMABS, IMAGINARY, IMARGUMENT, IMCONJUGATE, IMDIV, IMEXP, IMLN, IMPOWER, IMPRODUCT, IMREAL, IMSQRT, IMSUB, IMSUM, BESSELI, BESSELJ.
- lib/formula-advanced-registry.mjs: ENGINEERING_FUNCTIONS and ENGINEERING_FUNCTION_NAMES, kept separate from ADVANCED_FUNCTIONS (tests/formula-core.advanced.test.mjs expect exactly 27 there).
- Tests: tests/formula-advanced.complex.test.mjs (7 tests). Full suite: 468 pass.

## Step 3 — Byte text, URL, Thai, T-bill, VDB, EUROCONVERT (2026-12-12) — DONE
- New file: lib/formula-advanced-7.mjs (16 functions).
- Functions: LEFTB, RIGHTB, MIDB, LENB, FINDB, SEARCHB, REPLACEB, ASC, DBCS, JIS, PHONETIC, ENCODEURL, BAHTTEXT, TBILLPRICE, VDB, EUROCONVERT.
- Tests: tests/formula-advanced.text-finance.test.mjs (9 tests). Full suite: 477 pass.
- Byte functions follow Excel with a non-DBCS language: one character = one byte (LENB = LEN). setDbcsMode(true) in lib/formula-advanced-7.mjs counts wide East-Asian characters as 2 bytes.
- ASC / DBCS / JIS always convert between full-width and half-width forms (Excel with a Japanese language setting). Excel without DBCS returns the text unchanged.
- PHONETIC returns the text itself (no furigana data).
- ENCODEURL encodes everything except A-Z a-z 0-9 - _ . ~ (RFC 3986).
- BAHTTEXT follows Thai number-word rules (เอ็ด, ยี่สิบ, ล้าน groups); not compared with a real Excel.
- VDB matches all six Microsoft examples. EUROCONVERT has the fixed rates of ATS, BEF, DEM, ESP, EUR, FIM, FRF, GRD, IEP, ITL, LUF, NLG, PTE.

## Step 4 — Lambda family, pivots, info, XML (2026-12-12) — DONE
- New files: lib/formula-advanced-8.mjs, lib/formula-lambda-core.mjs, lib/formula-lambda-spill.mjs, tests/helpers/spill-sheet.mjs.
- Changed: lib/spill-functions.mjs (lambda / array functions join the spill engine), lib/formula-advanced-registry.mjs.
- Functions (20): AREAS, SHEET, CELL, INFO, PERCENTOF, FILTERXML, IMAGE, WEBSERVICE, GETPIVOTDATA, LAMBDA, ISOMITTED, MAP, REDUCE, SCAN, BYROW, BYCOL, MAKEARRAY, TRIMRANGE, GROUPBY, PIVOTBY.
- Tests: tests/formula-advanced.info-lambda.test.mjs (6) and tests/formula-lambda.spill.test.mjs (8). Full suite: 491 pass.
- Lambda parameters are bound by substituting values into the lambda body, so no parser change was needed.

## Known limitations
- WEBSERVICE: the engine is synchronous; it answers only from ctx.webCache, otherwise #VALUE!.
- GETPIVOTDATA: pivot data is not exposed to the formula engine; always #REF!.
- IMAGE: validates arguments and returns the image URL as text; no picture is drawn.
- FILTERXML: practical XPath subset (//b, /a/b[2], [@id='x'], /@id, [last()]); returns the first match only.
- BYROW / BYCOL: need a plain range reference (for example C1:D5), not a computed array.
- GROUPBY / PIVOTBY: named aggregate functions only (SUM, AVERAGE, COUNT, COUNTA, MAX, MIN, MEDIAN, PRODUCT, STDEV*, VAR*, PERCENTOF), no LAMBDA aggregator, no subtotals, no field_relationship. PIVOTBY takes one values column and one column field.
- CELL: "filename" is empty, "width" is 8. CELL needs a reference argument.
- Complex-number functions: range arguments collapse to the first cell (IMSUM(A1:A5) uses A1 only).
- BESSELJ / BESSELI use a numerical integral (match SciPy to 1e-12); Microsoft's BESSELJ(1.9,2)=0.329925829 differs in the 7th decimal.
- Not verified in a real browser: the spill display of MAP, GROUPBY, PIVOTBY (verified through a simulated spill bridge).
