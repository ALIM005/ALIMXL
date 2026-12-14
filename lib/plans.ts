// lib/plans.ts
// ALIMXL Pro feature registry.
//
// নিয়ম:
// - এই তালিকায় যা নেই, তা ডিফল্টভাবে Free।
// - নতুন Pro ফিচার যোগ করতে নিচের মতো একটি ব্লক বসান (শুরুতে ready: false)।
// - ready: false = ফিচার এখনো সম্পূর্ণ নয়। এগুলো Upgrade/বিক্রয় পেজে দেখাবেন না।
// - ফিচার সম্পূর্ণ ও পরীক্ষা শেষ হলে "⚠️" কমেন্ট মুছুন এবং ready: true করুন।
// - ফর্মুলা ফাংশন কখনো এখানে রাখবেন না (মেয়াদ শেষে পুরোনো ফাইল ভেঙে যাবে)।
// - ID একবার চালু হলে বদলাবেন না।

export type ProFeatureCategory =
  | "bangla"
  | "analysis"
  | "data"
  | "chart"
  | "export"
  | "automation"
  | "ai"
  | "security"
  | "template";

export interface ProFeature {
  id: string;
  title: string;
  description: string;
  category: ProFeatureCategory;
  ready: boolean;
  lockTitle: string;
  lockMessage: string;
}

export const PRO_FEATURES: Record<string, ProFeature> = {
  // =========================================================
  // বাংলা প্যাক
  // =========================================================

  "taka-words": {
    id: "taka-words",
    title: "টাকা-কথায়",
    description: "সংখ্যাকে বাংলা টাকার কথায় রূপান্তর করুন।",
    category: "bangla",
    ready: true,
    lockTitle: "টাকা-কথায় Pro ফিচার",
    lockMessage:
      "টাকা-কথায় Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  "bangla-calendar": {
    id: "bangla-calendar",
    title: "বাংলা ক্যালেন্ডার",
    description: "বঙ্গাব্দ, বাংলা মাস, ঋতু ও বাংলা তারিখ ব্যবহার করুন।",
    category: "bangla",
    ready: false,
    lockTitle: "বাংলা ক্যালেন্ডার Pro ফিচার",
    lockMessage:
      "বাংলা ক্যালেন্ডার Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  "hijri-calendar": {
    id: "hijri-calendar",
    title: "হিজরি ক্যালেন্ডার",
    description: "গ্রেগরিয়ান ও হিজরি তারিখ রূপান্তর করুন।",
    category: "bangla",
    ready: false,
    lockTitle: "হিজরি ক্যালেন্ডার Pro ফিচার",
    lockMessage:
      "হিজরি ক্যালেন্ডার Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  "bijoy-unicode": {
    id: "bijoy-unicode",
    title: "Bijoy → Unicode",
    description: "Bijoy টেক্সটকে Unicode বাংলায় রূপান্তর করুন।",
    category: "bangla",
    ready: false,
    lockTitle: "Bijoy → Unicode Pro ফিচার",
    lockMessage:
      "Bijoy → Unicode Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "bd-vat-tax-pack": {
    id: "bd-vat-tax-pack",
    title: "VAT ও ট্যাক্স প্যাক",
    description: "মূসক ও আয়করের হিসাব এক ক্লিকে করুন। হার প্রতি বছর আপডেট রাখতে হবে।",
    category: "bangla",
    ready: false,
    lockTitle: "VAT ও ট্যাক্স প্যাক Pro ফিচার",
    lockMessage:
      "VAT ও ট্যাক্স প্যাক Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "bd-invoice-generator": {
    id: "bd-invoice-generator",
    title: "চালান/ইনভয়েস জেনারেটর",
    description: "বাংলা ও ইংরেজিতে ব্র্যান্ডেড ইনভয়েস তৈরি ও পিডিএফ করুন।",
    category: "bangla",
    ready: false,
    lockTitle: "চালান/ইনভয়েস জেনারেটর Pro ফিচার",
    lockMessage:
      "চালান/ইনভয়েস জেনারেটর Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "bd-payroll-pack": {
    id: "bd-payroll-pack",
    title: "বেতন ও PF প্যাক",
    description: "বেতনশীট, ভাতা, কর্তন ও ভবিষ্যৎ তহবিলের হিসাব।",
    category: "bangla",
    ready: false,
    lockTitle: "বেতন ও PF প্যাক Pro ফিচার",
    lockMessage:
      "বেতন ও PF প্যাক Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "mobile-banking-import": {
    id: "mobile-banking-import",
    title: "bKash/Nagad স্টেটমেন্ট ইমপোর্ট",
    description: "মোবাইল ব্যাংকিং ও ব্যাংক স্টেটমেন্ট থেকে লেনদেন আনুন ও ক্যাটাগরি করুন।",
    category: "bangla",
    ready: false,
    lockTitle: "bKash/Nagad স্টেটমেন্ট ইমপোর্ট Pro ফিচার",
    lockMessage:
      "bKash/Nagad স্টেটমেন্ট ইমপোর্ট Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "bangla-ocr": {
    id: "bangla-ocr",
    title: "বাংলা OCR",
    description: "ছবি বা স্ক্যান থেকে বাংলা লেখা ও টেবিল শিটে আনুন।",
    category: "bangla",
    ready: false,
    lockTitle: "বাংলা OCR Pro ফিচার",
    lockMessage:
      "বাংলা OCR Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "bangla-voice-input": {
    id: "bangla-voice-input",
    title: "বাংলা ভয়েস ইনপুট",
    description: "কথা বলে সেলে ডেটা লিখুন।",
    category: "bangla",
    ready: false,
    lockTitle: "বাংলা ভয়েস ইনপুট Pro ফিচার",
    lockMessage:
      "বাংলা ভয়েস ইনপুট Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // =========================================================
  // ALIMXL Write
  // =========================================================

  "write-docx-export": {
    id: "write-docx-export",
    title: "Write — Word (.docx) ডাউনলোড",
    description: "ALIMXL Write থেকে Word (.docx) ফাইল ডাউনলোড করুন।",
    category: "export",
    ready: true,
    lockTitle: "Write — Word (.docx) ডাউনলোড Pro ফিচার",
    lockMessage:
      "Write থেকে Word (.docx) ডাউনলোড Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  "write-image-insert": {
    id: "write-image-insert",
    title: "Write — ছবি যোগ",
    description: "ALIMXL Write-এ ছবি যোগ ও সাইজ বদলান।",
    category: "export",
    ready: true,
    lockTitle: "Write — ছবি যোগ Pro ফিচার",
    lockMessage:
      "Write-এ ছবি যোগ Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // =========================================================
  // উন্নত বিশ্লেষণ
  // =========================================================

  "scenario-manager": {
    id: "scenario-manager",
    title: "Scenario Manager",
    description: "একাধিক ব্যবসায়িক পরিস্থিতি তৈরি, সংরক্ষণ ও তুলনা করুন।",
    category: "analysis",
    ready: true,
    lockTitle: "Scenario Manager Pro ফিচার",
    lockMessage:
      "Scenario Manager Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  "what-if-data-table": {
    id: "what-if-data-table",
    title: "What-If Data Table",
    description: "এক বা একাধিক ইনপুট বদলে ফলাফলের প্রভাব বিশ্লেষণ করুন।",
    category: "analysis",
    ready: true,
    lockTitle: "What-If Data Table Pro ফিচার",
    lockMessage:
      "What-If Data Table Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  "forecast-sheet": {
    id: "forecast-sheet",
    title: "Forecast Sheet",
    description: "ঐতিহাসিক ডেটা থেকে ভবিষ্যৎ প্রবণতা ও পূর্বাভাস তৈরি করুন।",
    category: "analysis",
    ready: true,
    lockTitle: "Forecast Sheet Pro ফিচার",
    lockMessage:
      "Forecast Sheet Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ Solver: কোডে শুধু ফাঁকা বোতাম আছে, আসল গণনা নেই। বানানো শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "solver": {
    id: "solver",
    title: "Solver",
    description: "সীমাবদ্ধতার মধ্যে সর্বোত্তম সমাধান খুঁজুন।",
    category: "analysis",
    ready: false,
    lockTitle: "Solver Pro ফিচার",
    lockMessage:
      "Solver Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  "data-analysis-toolpak": {
    id: "data-analysis-toolpak",
    title: "Data Analysis ToolPak",
    description: "Descriptive Statistics, Histogram, Regression ও অন্যান্য বিশ্লেষণ চালান।",
    category: "analysis",
    ready: true,
    lockTitle: "Data Analysis ToolPak Pro ফিচার",
    lockMessage:
      "Data Analysis ToolPak Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  "pivotchart": {
    id: "pivotchart",
    title: "PivotChart",
    description: "Pivot ডেটা থেকে ইন্টারঅ্যাক্টিভ বিশ্লেষণ চার্ট তৈরি করুন।",
    category: "analysis",
    ready: true,
    lockTitle: "PivotChart Pro ফিচার",
    lockMessage:
      "PivotChart Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "monte-carlo": {
    id: "monte-carlo",
    title: "Monte Carlo সিমুলেশন",
    description: "হাজারো এলোমেলো দৃশ্যে ঝুঁকি ও সম্ভাবনা বিশ্লেষণ করুন।",
    category: "analysis",
    ready: false,
    lockTitle: "Monte Carlo সিমুলেশন Pro ফিচার",
    lockMessage:
      "Monte Carlo সিমুলেশন Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "sensitivity-analysis": {
    id: "sensitivity-analysis",
    title: "Sensitivity Analysis",
    description: "কোন ইনপুট ফলাফলে সবচেয়ে বেশি প্রভাব ফেলে তা দেখুন।",
    category: "analysis",
    ready: false,
    lockTitle: "Sensitivity Analysis Pro ফিচার",
    lockMessage:
      "Sensitivity Analysis Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "regression-wizard": {
    id: "regression-wizard",
    title: "Regression উইজার্ড",
    description: "ধাপে ধাপে রিগ্রেশন চালিয়ে ফলাফল ব্যাখ্যাসহ পান।",
    category: "analysis",
    ready: false,
    lockTitle: "Regression উইজার্ড Pro ফিচার",
    lockMessage:
      "Regression উইজার্ড Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "loan-emi-planner": {
    id: "loan-emi-planner",
    title: "Loan/EMI Planner",
    description: "কিস্তি, সুদ, মেয়াদ ও অ্যামোর্টাইজেশন শিডিউল তৈরি করুন।",
    category: "analysis",
    ready: false,
    lockTitle: "Loan/EMI Planner Pro ফিচার",
    lockMessage:
      "Loan/EMI Planner Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "financial-statements-pack": {
    id: "financial-statements-pack",
    title: "আর্থিক বিবরণী প্যাক",
    description: "লাভ-ক্ষতি, স্থিতিপত্র ও ক্যাশ ফ্লো স্বয়ংক্রিয়ভাবে সাজান।",
    category: "analysis",
    ready: false,
    lockTitle: "আর্থিক বিবরণী প্যাক Pro ফিচার",
    lockMessage:
      "আর্থিক বিবরণী প্যাক Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "cohort-abc-analysis": {
    id: "cohort-abc-analysis",
    title: "ABC ও Cohort বিশ্লেষণ",
    description: "পণ্য ও গ্রাহক শ্রেণিবিন্যাস এবং ধরে-রাখার হার বিশ্লেষণ।",
    category: "analysis",
    ready: false,
    lockTitle: "ABC ও Cohort বিশ্লেষণ Pro ফিচার",
    lockMessage:
      "ABC ও Cohort বিশ্লেষণ Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // =========================================================
  // উন্নত ডেটা টুল
  // =========================================================

  // ⚠️ ইঞ্জিনে আছে, UI-তে বোতাম যোগ করতে হবে। বোতাম যোগ ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "excel-table": {
    id: "excel-table",
    title: "Excel Table",
    description: "ডেটাকে স্ট্রাকচার্ড টেবিলে রূপান্তর করুন এবং সহজে পরিচালনা করুন।",
    category: "data",
    ready: false,
    lockTitle: "Excel Table Pro ফিচার",
    lockMessage:
      "Excel Table Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ ইঞ্জিনে আছে, UI-তে বোতাম যোগ করতে হবে। বোতাম যোগ ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "slicer": {
    id: "slicer",
    title: "Slicer",
    description: "টেবিল ও Pivot ডেটা দ্রুত ফিল্টার করার ভিজ্যুয়াল কন্ট্রোল ব্যবহার করুন।",
    category: "data",
    ready: false,
    lockTitle: "Slicer Pro ফিচার",
    lockMessage:
      "Slicer Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ ইঞ্জিনে আছে, UI-তে বোতাম যোগ করতে হবে। বোতাম যোগ ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "advanced-filter": {
    id: "advanced-filter",
    title: "Advanced Filter",
    description: "জটিল শর্ত, একাধিক কলাম ও ইউনিক রেকর্ড দিয়ে ডেটা ফিল্টার করুন।",
    category: "data",
    ready: false,
    lockTitle: "Advanced Filter Pro ফিচার",
    lockMessage:
      "Advanced Filter Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "power-query-import": {
    id: "power-query-import",
    title: "Power Query Import",
    description: "একাধিক সোর্স থেকে ডেটা আনুন, পরিষ্কার করুন ও রূপান্তর করুন।",
    category: "data",
    ready: false,
    lockTitle: "Power Query Import Pro ফিচার",
    lockMessage:
      "Power Query Import Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "data-model-pivot": {
    id: "data-model-pivot",
    title: "ডেটা মডেল ও Multi-table Pivot",
    description: "একাধিক টেবিল সংযুক্ত করে একসাথে Pivot করুন।",
    category: "data",
    ready: false,
    lockTitle: "ডেটা মডেল ও Multi-table Pivot Pro ফিচার",
    lockMessage:
      "ডেটা মডেল ও Multi-table Pivot Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "data-cleaning-assistant": {
    id: "data-cleaning-assistant",
    title: "Data Cleaning Assistant",
    description: "ডুপ্লিকেট, ফাঁকা ঘর, ভুল ফরম্যাট ও বানান এক জায়গায় ঠিক করুন।",
    category: "data",
    ready: false,
    lockTitle: "Data Cleaning Assistant Pro ফিচার",
    lockMessage:
      "Data Cleaning Assistant Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "fuzzy-match": {
    id: "fuzzy-match",
    title: "Fuzzy Match/Lookup",
    description: "প্রায় এক রকম নাম মিলিয়ে ডেটা যুক্ত করুন।",
    category: "data",
    ready: false,
    lockTitle: "Fuzzy Match/Lookup Pro ফিচার",
    lockMessage:
      "Fuzzy Match/Lookup Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "multi-file-merge": {
    id: "multi-file-merge",
    title: "একাধিক ফাইল মার্জ",
    description: "অনেক ফাইল বা শিটের ডেটা একসাথে জোড়া দিন।",
    category: "data",
    ready: false,
    lockTitle: "একাধিক ফাইল মার্জ Pro ফিচার",
    lockMessage:
      "একাধিক ফাইল মার্জ Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "external-data-connect": {
    id: "external-data-connect",
    title: "বাহ্যিক ডেটা সংযোগ",
    description: "Google Sheets, CSV লিংক ও API থেকে ডেটা আনুন এবং রিফ্রেশ করুন।",
    category: "data",
    ready: false,
    lockTitle: "বাহ্যিক ডেটা সংযোগ Pro ফিচার",
    lockMessage:
      "বাহ্যিক ডেটা সংযোগ Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // =========================================================
  // প্রিমিয়াম চার্ট ও ড্যাশবোর্ড
  // =========================================================

  // ⚠️ ইঞ্জিনে আছে, UI-তে বোতাম যোগ করতে হবে। বোতাম যোগ ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "waterfall-chart": {
    id: "waterfall-chart",
    title: "Waterfall Chart",
    description: "আয়, ব্যয়, লাভ-ক্ষতি ও পরিবর্তনের Waterfall চার্ট তৈরি করুন।",
    category: "chart",
    ready: false,
    lockTitle: "Waterfall Chart Pro ফিচার",
    lockMessage:
      "Waterfall Chart Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ ইঞ্জিনে আছে, UI-তে বোতাম যোগ করতে হবে। বোতাম যোগ ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "funnel-chart": {
    id: "funnel-chart",
    title: "Funnel Chart",
    description: "বিক্রয়, লিড বা কাস্টমার ফানেল ভিজ্যুয়ালাইজ করুন।",
    category: "chart",
    ready: false,
    lockTitle: "Funnel Chart Pro ফিচার",
    lockMessage:
      "Funnel Chart Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ ইঞ্জিনে আছে, UI-তে বোতাম যোগ করতে হবে। বোতাম যোগ ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "treemap-chart": {
    id: "treemap-chart",
    title: "Treemap Chart",
    description: "হায়ারার্কিক্যাল ডেটার অনুপাত ও তুলনা দেখুন।",
    category: "chart",
    ready: false,
    lockTitle: "Treemap Chart Pro ফিচার",
    lockMessage:
      "Treemap Chart Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ ইঞ্জিনে আছে, UI-তে বোতাম যোগ করতে হবে। বোতাম যোগ ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "pareto-chart": {
    id: "pareto-chart",
    title: "Pareto Chart",
    description: "সবচেয়ে গুরুত্বপূর্ণ কারণ ও ৮০/২০ বিশ্লেষণ করুন।",
    category: "chart",
    ready: false,
    lockTitle: "Pareto Chart Pro ফিচার",
    lockMessage:
      "Pareto Chart Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ ইঞ্জিনে আছে, UI-তে বোতাম যোগ করতে হবে। বোতাম যোগ ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "trendline": {
    id: "trendline",
    title: "Trendline",
    description: "চার্টে ট্রেন্ডলাইন, ফোরকাস্ট ও সমীকরণ যোগ করুন।",
    category: "chart",
    ready: false,
    lockTitle: "Trendline Pro ফিচার",
    lockMessage:
      "Trendline Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "dashboard-builder": {
    id: "dashboard-builder",
    title: "ড্যাশবোর্ড বিল্ডার",
    description: "চার্ট, KPI কার্ড ও স্লাইসার এক পাতায় সাজান।",
    category: "chart",
    ready: false,
    lockTitle: "ড্যাশবোর্ড বিল্ডার Pro ফিচার",
    lockMessage:
      "ড্যাশবোর্ড বিল্ডার Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "gantt-chart": {
    id: "gantt-chart",
    title: "Gantt Chart",
    description: "প্রজেক্টের কাজ ও সময়সূচি দেখুন।",
    category: "chart",
    ready: false,
    lockTitle: "Gantt Chart Pro ফিচার",
    lockMessage:
      "Gantt Chart Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "bangladesh-map-chart": {
    id: "bangladesh-map-chart",
    title: "বাংলাদেশ মানচিত্র চার্ট",
    description: "বিভাগ ও জেলাভিত্তিক ডেটা মানচিত্রে রঙ করে দেখান।",
    category: "chart",
    ready: false,
    lockTitle: "বাংলাদেশ মানচিত্র চার্ট Pro ফিচার",
    lockMessage:
      "বাংলাদেশ মানচিত্র চার্ট Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "heatmap-gauge": {
    id: "heatmap-gauge",
    title: "Heatmap ও Gauge",
    description: "তাপ-মানচিত্র ও গেজ চার্ট দিয়ে লক্ষ্য বনাম অর্জন দেখান।",
    category: "chart",
    ready: false,
    lockTitle: "Heatmap ও Gauge Pro ফিচার",
    lockMessage:
      "Heatmap ও Gauge Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "chart-themes": {
    id: "chart-themes",
    title: "কাস্টম চার্ট থিম",
    description: "নিজের ব্র্যান্ডের রং ও ফন্টে চার্ট থিম সংরক্ষণ করুন।",
    category: "chart",
    ready: false,
    lockTitle: "কাস্টম চার্ট থিম Pro ফিচার",
    lockMessage:
      "কাস্টম চার্ট থিম Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // =========================================================
  // এক্সপোর্ট ও প্রিন্ট
  // =========================================================

  // ⚠️ চার্টসহ XLSX সেভ এখনো সম্পূর্ণ নয়। কাজ শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "chart-xlsx-export": {
    id: "chart-xlsx-export",
    title: "চার্টসহ XLSX সেভ",
    description: "চার্টসহ ওয়ার্কবুক XLSX ফরম্যাটে সেভ করুন।",
    category: "export",
    ready: false,
    lockTitle: "চার্টসহ XLSX সেভ Pro ফিচার",
    lockMessage:
      "চার্টসহ XLSX সেভ Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ ইঞ্জিনে আছে, UI-তে সেভ অপশন যোগ করতে হবে। যোগ ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "ods-export": {
    id: "ods-export",
    title: "ODS এক্সপোর্ট",
    description: "ওয়ার্কবুক ODS ফরম্যাটে সেভ করুন।",
    category: "export",
    ready: false,
    lockTitle: "ODS এক্সপোর্ট Pro ফিচার",
    lockMessage:
      "ODS এক্সপোর্ট Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই (প্রিন্ট/এক্সপোর্টে ওয়াটারমার্ক বসানোর ব্যবস্থাই নেই)। বানানো শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "watermark-free-export": {
    id: "watermark-free-export",
    title: "ওয়াটারমার্কহীন এক্সপোর্ট",
    description: "ওয়াটারমার্ক ছাড়া প্রিন্ট ও এক্সপোর্ট করুন।",
    category: "export",
    ready: false,
    lockTitle: "ওয়াটারমার্কহীন এক্সপোর্ট Pro ফিচার",
    lockMessage:
      "ওয়াটারমার্কহীন এক্সপোর্ট Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "branded-pdf-export": {
    id: "branded-pdf-export",
    title: "ব্র্যান্ডেড PDF এক্সপোর্ট",
    description: "নিজের লোগো, হেডার-ফুটার ও রঙে PDF রিপোর্ট বানান।",
    category: "export",
    ready: false,
    lockTitle: "ব্র্যান্ডেড PDF এক্সপোর্ট Pro ফিচার",
    lockMessage:
      "ব্র্যান্ডেড PDF এক্সপোর্ট Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "batch-print-export": {
    id: "batch-print-export",
    title: "ব্যাচ প্রিন্ট ও এক্সপোর্ট",
    description: "একাধিক শিট বা ফাইল একসাথে প্রিন্ট বা PDF করুন।",
    category: "export",
    ready: false,
    lockTitle: "ব্যাচ প্রিন্ট ও এক্সপোর্ট Pro ফিচার",
    lockMessage:
      "ব্যাচ প্রিন্ট ও এক্সপোর্ট Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "mail-merge": {
    id: "mail-merge",
    title: "মেইল/SMS মার্জ",
    description: "শিটের তালিকা থেকে ব্যক্তিগতকৃত বার্তা ও পিডিএফ তৈরি করুন।",
    category: "export",
    ready: false,
    lockTitle: "মেইল/SMS মার্জ Pro ফিচার",
    lockMessage:
      "মেইল/SMS মার্জ Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // =========================================================
  // অটোমেশন
  // =========================================================

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "macro-recorder": {
    id: "macro-recorder",
    title: "ম্যাক্রো রেকর্ডার",
    description: "বারবার করা কাজ রেকর্ড করে এক ক্লিকে চালান।",
    category: "automation",
    ready: false,
    lockTitle: "ম্যাক্রো রেকর্ডার Pro ফিচার",
    lockMessage:
      "ম্যাক্রো রেকর্ডার Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "custom-functions": {
    id: "custom-functions",
    title: "কাস্টম ফাংশন",
    description: "নিজের ফর্মুলা ফাংশন লিখে সংরক্ষণ করুন।",
    category: "automation",
    ready: false,
    lockTitle: "কাস্টম ফাংশন Pro ফিচার",
    lockMessage:
      "কাস্টম ফাংশন Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "scheduled-refresh-reports": {
    id: "scheduled-refresh-reports",
    title: "নির্ধারিত রিফ্রেশ ও রিপোর্ট",
    description: "নির্দিষ্ট সময়ে ডেটা হালনাগাদ ও রিপোর্ট তৈরি করুন।",
    category: "automation",
    ready: false,
    lockTitle: "নির্ধারিত রিফ্রেশ ও রিপোর্ট Pro ফিচার",
    lockMessage:
      "নির্ধারিত রিফ্রেশ ও রিপোর্ট Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "workflow-rules": {
    id: "workflow-rules",
    title: "ওয়ার্কফ্লো নিয়ম",
    description: "শর্ত পূরণ হলে স্বয়ংক্রিয় রঙ, বার্তা বা কাজ চালু করুন।",
    category: "automation",
    ready: false,
    lockTitle: "ওয়ার্কফ্লো নিয়ম Pro ফিচার",
    lockMessage:
      "ওয়ার্কফ্লো নিয়ম Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // =========================================================
  // AI ও ডকুমেন্ট
  // =========================================================

  "pdf-table-import": {
    id: "pdf-table-import",
    title: "PDF টেবিল ইমপোর্ট",
    description: "PDF ফাইল থেকে টেবিল ডেটা সনাক্ত করে স্প্রেডশিটে আনুন।",
    category: "ai",
    ready: true,
    lockTitle: "PDF টেবিল ইমপোর্ট Pro ফিচার",
    lockMessage:
      "PDF টেবিল ইমপোর্ট Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  "ai-background-remove": {
    id: "ai-background-remove",
    title: "AI Background Remove",
    description: "Photo Studio-তে AI দিয়ে ছবির ব্যাকগ্রাউন্ড সরান।",
    category: "ai",
    ready: true,
    lockTitle: "AI Background Remove Pro ফিচার",
    lockMessage:
      "AI Background Remove Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার তৈরি চলছে (ধাপ ১: সফটওয়্যার সহকারী)। পরীক্ষা শেষ ও Pro সিদ্ধান্ত নেওয়ার পর এই কমেন্ট মুছে ready: true করুন।
  "ai-assistant": {
    id: "ai-assistant",
    title: "AI সহকারী",
    description: "বাংলা বা ইংরেজিতে প্রশ্ন করে সফটওয়্যারের ফিচার, শর্টকাট ও ব্যবহারবিধি জানুন।",
    category: "ai",
    ready: true,
    lockTitle: "AI সহকারী Pro ফিচার",
    lockMessage:
      "AI সহকারী Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "ai-data-insights": {
    id: "ai-data-insights",
    title: "AI Data Insights",
    description: "ডেটা থেকে স্বয়ংক্রিয় ইনসাইট, সারসংক্ষেপ ও সুপারিশ পান।",
    category: "ai",
    ready: false,
    lockTitle: "AI Data Insights Pro ফিচার",
    lockMessage:
      "AI Data Insights Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "ai-formula-helper": {
    id: "ai-formula-helper",
    title: "AI Formula Helper",
    description: "বাংলা বা ইংরেজিতে কী করতে চান লিখুন; উপযুক্ত ফর্মুলা পান।",
    category: "ai",
    ready: false,
    lockTitle: "AI Formula Helper Pro ফিচার",
    lockMessage:
      "AI Formula Helper Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "ai-chart-suggest": {
    id: "ai-chart-suggest",
    title: "AI চার্ট পরামর্শ",
    description: "ডেটা দেখে সবচেয়ে উপযুক্ত চার্ট প্রস্তাব ও তৈরি করে দেয়।",
    category: "ai",
    ready: false,
    lockTitle: "AI চার্ট পরামর্শ Pro ফিচার",
    lockMessage:
      "AI চার্ট পরামর্শ Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "ai-bangla-assistant": {
    id: "ai-bangla-assistant",
    title: "AI বাংলা সহকারী",
    description: "বাংলায় প্রশ্ন করে শিটের ডেটা নিয়ে উত্তর ও বিশ্লেষণ পান।",
    category: "ai",
    ready: false,
    lockTitle: "AI বাংলা সহকারী Pro ফিচার",
    lockMessage:
      "AI বাংলা সহকারী Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "ai-sheet-summary": {
    id: "ai-sheet-summary",
    title: "AI শিট সারসংক্ষেপ",
    description: "বড় শিটের সংক্ষিপ্ত বাংলা বা ইংরেজি সারাংশ।",
    category: "ai",
    ready: false,
    lockTitle: "AI শিট সারসংক্ষেপ Pro ফিচার",
    lockMessage:
      "AI শিট সারসংক্ষেপ Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // =========================================================
  // সহযোগিতা ও নিরাপত্তা
  // =========================================================

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "workbook-encryption": {
    id: "workbook-encryption",
    title: "ওয়ার্কবুক এনক্রিপশন",
    description: "পাসওয়ার্ড দিয়ে ফাইল এনক্রিপ্ট ও সুরক্ষিত করুন।",
    category: "security",
    ready: false,
    lockTitle: "ওয়ার্কবুক এনক্রিপশন Pro ফিচার",
    lockMessage:
      "ওয়ার্কবুক এনক্রিপশন Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "version-history": {
    id: "version-history",
    title: "ভার্সন হিস্ট্রি",
    description: "ফাইলের আগের সংস্করণ দেখুন ও ফিরিয়ে আনুন।",
    category: "security",
    ready: false,
    lockTitle: "ভার্সন হিস্ট্রি Pro ফিচার",
    lockMessage:
      "ভার্সন হিস্ট্রি Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  "share-readonly-link": {
    id: "share-readonly-link",
    title: "শেয়ার লিংক (শুধু দেখা)",
    description: "লিংকের মাধ্যমে ফাইল শুধু-পড়ার জন্য শেয়ার করুন।",
    category: "security",
    ready: true,
    lockTitle: "শেয়ার লিংক (শুধু দেখা) Pro ফিচার",
    lockMessage:
      "শেয়ার লিংক (শুধু দেখা) Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "realtime-collaboration": {
    id: "realtime-collaboration",
    title: "রিয়েল-টাইম সহযোগিতা",
    description: "একসাথে একাধিক জন একই ফাইলে কাজ করুন।",
    category: "security",
    ready: false,
    lockTitle: "রিয়েল-টাইম সহযোগিতা Pro ফিচার",
    lockMessage:
      "রিয়েল-টাইম সহযোগিতা Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "comments-mentions": {
    id: "comments-mentions",
    title: "মন্তব্য ও মেনশন",
    description: "সেলে মন্তব্য করুন ও সহকর্মীকে মেনশন করুন।",
    category: "security",
    ready: false,
    lockTitle: "মন্তব্য ও মেনশন Pro ফিচার",
    lockMessage:
      "মন্তব্য ও মেনশন Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // ⚠️ এই ফিচার সফটওয়্যারে নেই। বানানো ও পরীক্ষা শেষ হলে এই কমেন্ট মুছে ready: true করুন।
  "audit-log": {
    id: "audit-log",
    title: "অডিট লগ",
    description: "কে কখন কী বদলেছে তার রেকর্ড দেখুন।",
    category: "security",
    ready: false,
    lockTitle: "অডিট লগ Pro ফিচার",
    lockMessage:
      "অডিট লগ Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  // =========================================================
  // টেমপ্লেট, ক্লাউড ও সহায়তা
  // =========================================================

  // ⚠️ আলাদা প্রিমিয়াম টেমপ্লেট এখনো নেই। built-in-templates.ts থেকে কোনগুলো Pro হবে ঠিক করে ভাগ করুন, তারপর এই কমেন্ট মুছে ready: true করুন।
  "premium-templates": {
    id: "premium-templates",
    title: "প্রিমিয়াম টেমপ্লেট",
    description: "ইনভয়েস, হিসাব, বেতন, ইনভেন্টরি, রিপোর্ট ও বাংলা ব্যবসার টেমপ্লেট ব্যবহার করুন।",
    category: "template",
    ready: false,
    lockTitle: "প্রিমিয়াম টেমপ্লেট Pro ফিচার",
    lockMessage:
      "প্রিমিয়াম টেমপ্লেট Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  "share-email": {
    id: "share-email",
    title: "Share — ইমেইলে পাঠান",
    description: "Share মেনু থেকে ওয়ার্কবুক (.xlsx) ডাউনলোড করে ইমেইল অ্যাপ খুলুন।",
    category: "export",
    ready: true,
    lockTitle: "ইমেইলে পাঠান Pro ফিচার",
    lockMessage:
      "Share মেনু থেকে ইমেইলে পাঠানো Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  "share-email-attach": {
    id: "share-email-attach",
    title: "Share — সংযুক্তিসহ ইমেইল",
    description: "ওয়ার্কবুক (.xlsx) ফাইল সংযুক্ত করে সরাসরি ইমেইলে পাঠান।",
    category: "export",
    ready: true,
    lockTitle: "সংযুক্তিসহ ইমেইল Pro ফিচার",
    lockMessage:
      "ফাইল সংযুক্ত করে ইমেইল পাঠানো Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },

  "cloud-backup": {
    id: "cloud-backup",
    title: "Cloud backup & sync",
    description: "Save workbooks to the cloud, restore them, and sync across devices.",
    category: "template",
    ready: true,
    lockTitle: "Cloud backup & sync is a Pro feature",
    lockMessage:
      "Cloud backup & sync is available with Pro. Activate or renew Pro to use it.",
  },

  // ⚠️ এটি সফটওয়্যারের ফিচার নয়, সেবা। সহায়তা চ্যানেল চালু হলে এই কমেন্ট মুছে ready: true করুন।
  "priority-support": {
    id: "priority-support",
    title: "অগ্রাধিকার সহায়তা",
    description: "WhatsApp, ইমেইল ও SMS-এ অগ্রাধিকার সহায়তা পান।",
    category: "template",
    ready: false,
    lockTitle: "অগ্রাধিকার সহায়তা Pro ফিচার",
    lockMessage:
      "অগ্রাধিকার সহায়তা Pro সংস্করণের ফিচার। Pro সক্রিয় করুন অথবা নবায়ন করুন।",
  },
};

// =========================================================
// সহায়ক ফাংশন
// =========================================================

export function isProFeature(featureId: string): boolean {
  return Object.prototype.hasOwnProperty.call(PRO_FEATURES, featureId);
}

export function getProFeature(featureId: string): ProFeature | null {
  const feature = PRO_FEATURES[featureId];
  return feature ?? null;
}

/** শুধু সম্পূর্ণ ফিচার: Upgrade/বিক্রয় পেজে এটি ব্যবহার করুন। */
export function getSellableProFeatures(): ProFeature[] {
  return Object.values(PRO_FEATURES).filter((feature) => feature.ready);
}

/** এখনো বাকি ফিচার: শুধু আপনার নিজের করণীয় তালিকার জন্য। */
export function getPlannedProFeatures(): ProFeature[] {
  return Object.values(PRO_FEATURES).filter((feature) => !feature.ready);
}

export function getProFeaturesByCategory(
  category: ProFeatureCategory,
  readyOnly = true,
): ProFeature[] {
  return Object.values(PRO_FEATURES).filter(
    (feature) => feature.category === category && (!readyOnly || feature.ready),
  );
}

export const PRO_FEATURE_IDS: string[] = Object.keys(PRO_FEATURES);