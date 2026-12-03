# ALIMXL — যাচাই অবস্থা

- কমিট: `c8e8be8` (2026-12-03 16:38:42 +0600); uncommitted পরিবর্তন: হ্যাঁ (uncommitted পরিবর্তন আছে)
- প্রমাণ-স্তর: A = কোড/কমান্ড চালিয়ে, B = হিউরিস্টিক, C = মালিকের দাবি, D = অযাচাই
- এই ফাইল `node scripts/generate-result-sheets.mjs` দিয়ে তৈরি। হাতে সম্পাদনা করবেন না।

## কোড থেকে যাচাই (A)
- মেনু action: 200টি (base `eed994e`-এ 94টি, নতুন 106টি)
- plans.ts: ready true 8, false 59
- =SUM(MyR) (নামকৃত রেঞ্জ ফর্মুলায়): #NAME?
- 444টি নামের তালিকায় ইঞ্জিনে অনুপস্থিত: 92টি (স্পিল ইঞ্জিনে আছে: 21টি)
- ODS-এর উল্লেখ page.tsx-এ: 0
- page.tsx: 27816 লাইন; page.tsx উল্লেখ করা টেস্ট: 2টি ফাইল
- রুটে অস্থায়ী স্ক্রিপ্ট: apply-file-menu-fix.mjs, fix-lint-all.mjs, fix-mailto.mjs, fix-ts-export.mjs
- declared টেস্ট (স্ট্যাটিক গণনা): 403; টেস্ট চালানো: tests 446, pass 445, fail 0, todo 1

## ইঞ্জিনে আছে, page.tsx-এ নেই (সংখ্যা: missing-features / page.tsx)
- Slicer: 36 / 0
- createTable: 3 / 0
- advancedFilter: 3 / 0
- waterfall: 4 / 0
- funnel: 4 / 0
- treemap: 5 / 0
- pareto: 4 / 0
- trendline: 7 / 0
- injectCharts: 3 / 0

## ম্যানুয়াল পরীক্ষা (docs/manual-test-log.csv)
- পাস 0, ফেল 0, মোট সারি 106; পাস-হার (পরীক্ষিতদের মধ্যে): রেকর্ড নেই
- ফাঁকা সারি = অপরীক্ষিত। মালিকের ৯০–৯৫% দাবি তখনই সংখ্যায় আসবে যখন লগ ভরা হবে।

## যাচাই হয়নি
- ব্রাউজারে আচরণ, পারফরম্যান্স, XLSX রাউন্ড-ট্রিপ (exceljs দরকার), স্কোর ও অন্য সফটওয়্যারের সাথে তুলনা।
