export type HelpLang = "en" | "bn";

export const HELP_LANG_LABELS: Record<HelpLang, string> = {
  en: "English",
  bn: "বাংলা",
};

export const HELP_FACTS = {
  productName: "ALIMXL",
  version: "10.0.0",
  edition: "Free Local Edition",
  company: "Smart Family IT Solutions World",
  founder: "H. M. Alim Uddin",
  email: "smartfamilyitsolutionsworld@gmail.com",
  phoneDisplay: "+880 1934 111005",
  phoneTel: "+8801934111005",
  whatsappUrl: "https://wa.me/8801934111005",
  whatsappUsername: "smartfamilyitsolutionsworld",
  companySite: "https://smartfamilyitsolutionsworld.com",
  appSite: "https://www.alimxl.app",
  facebookUrl: "https://www.facebook.com/SmartFamilyITSolutionsWorld/",
  youtubeUrl: "https://www.youtube.com/@analimtv",
  youtubeName: "AN Alim tv",
  address: "Burdeo, Companyganj-3140, Sylhet",
  // PENDING: replace with the real license when it is issued.
  license: "PLACEHOLDER-LICENSE-ALIMXL-2026",
  copyrightYear: "2026",
  // PENDING: set to real URLs when they exist; null keeps the item hidden.
  privacyUrl: null as string | null,
  termsUrl: null as string | null,
} as const;

// Leadership list as provided by the founder. name: null means the name is not announced yet.
// TODO: confirm spelling of entries 3 and 7 and fill entry 8.
export const HELP_TEAM: ReadonlyArray<{ no: number; name: string | null; role: string }> = [
  { no: 1, name: "H. M. Alim Uddin", role: "Founder & CEO" },
  { no: 2, name: "Md. Hafiz Shamsudduha", role: "Chairman" },
  { no: 3, name: "Monoara Aktet", role: "Director" },
  { no: 4, name: "Md. Balal Hossain", role: "Director" },
  { no: 5, name: "Md. Islam Uddin", role: "Director" },
  { no: 6, name: "Najmin Akter Sharmin", role: "Director" },
  { no: 7, name: "Suhada Begum", role: "Executive Director" },
  { no: 8, name: null, role: "Honorary Advisor" },
];

export type HelpCopy = {
  title: string;
  languageLabel: string;
  close: string;
  tabs: { contact: string; report: string; about: string; links: string; data: string };
  contact: { heading: string; email: string; phone: string; whatsapp: string; username: string; hours: string; hoursValue: string; languages: string; languagesValue: string };
  report: { heading: string; intro: string; items: string[] };
  about: { heading: string; version: string; tagline: string; description: string; attribution: string; founder: string; address: string; license: string; licensePending: string; copyright: string };
  links: { heading: string; companySite: string; appSite: string; facebook: string; youtube: string; youtubeNote: string };
  data: { heading: string; items: string[] };
};

export const HELP_COPY: Record<HelpLang, HelpCopy> = {
  en: {
    title: "Help",
    languageLabel: "Language",
    close: "Close",
    tabs: { contact: "Contact Support", report: "Report a Problem", about: "About ALIMXL", links: "Links", data: "Data and Storage" },
    contact: {
      heading: "Contact Support",
      email: "Email",
      phone: "Phone / WhatsApp",
      whatsapp: "WhatsApp Business",
      username: "WhatsApp username",
      hours: "Support hours",
      hoursValue: "Saturday to Thursday, 12:00 PM to 8:00 PM (Asia/Dhaka, UTC+6)",
      languages: "Languages",
      languagesValue: "English and Bangla",
    },
    report: {
      heading: "Report a Problem",
      intro: "Please email us and include:",
      items: [
        "What you were doing",
        "What happened",
        "What you expected to happen",
        "Your browser and device",
        "A screenshot or screen recording, if possible",
      ],
    },
    about: {
      heading: "About ALIMXL",
      version: "Version",
      tagline: "Spreadsheets, documents, slides, drawing and AI in one workspace.",
      description: "Create workbooks, manage accounting, HR, payroll, inventory and sales, practise IELTS, edit photos and use the Bangla voice AI assistant.",
      attribution: "A software product by Smart Family IT Solutions World.",
      founder: "Founder & CEO",
      address: "Address",
      license: "License",
      licensePending: "Pending",
      copyright: "All rights reserved.",
    },
    links: {
      heading: "Links",
      companySite: "Company website",
      appSite: "App website",
      facebook: "Facebook",
      youtube: "YouTube",
      youtubeNote: "Discussion and updates about ALIMXL",
    },
    data: {
      heading: "Data and Storage",
      items: [
        "Workbooks you save locally are kept in your browser's IndexedDB on this device.",
        "Recovery drafts are also kept in IndexedDB. They are not a replacement for saving or exporting your own backups.",
        "Export backups regularly. A local save is not an independent backup.",
      ],
    },
  },
  bn: {
    title: "হেল্প",
    languageLabel: "ভাষা",
    close: "বন্ধ করুন",
    tabs: { contact: "সহায়তা কেন্দ্র", report: "সমস্যা রিপোর্ট করুন", about: "ALIMXL সম্পর্কে", links: "লিঙ্ক", data: "ডেটা ও সংরক্ষণ" },
    contact: {
      heading: "সহায়তা কেন্দ্র",
      email: "ইমেইল",
      phone: "ফোন / WhatsApp",
      whatsapp: "WhatsApp Business",
      username: "WhatsApp ইউজারনেম",
      hours: "সহায়তার সময়",
      hoursValue: "শনিবার থেকে বৃহস্পতিবার, দুপুর ১২টা থেকে রাত ৮টা (Asia/Dhaka, UTC+6)",
      languages: "ভাষা",
      languagesValue: "বাংলা ও ইংরেজি",
    },
    report: {
      heading: "সমস্যা রিপোর্ট করুন",
      intro: "অনুগ্রহ করে ইমেইল করুন এবং জানান:",
      items: [
        "আপনি কী করছিলেন",
        "কী ঘটেছে",
        "কী হওয়ার কথা ছিল",
        "আপনার ব্রাউজার ও ডিভাইস",
        "সম্ভব হলে স্ক্রিনশট বা স্ক্রিন রেকর্ডিং",
      ],
    },
    about: {
      heading: "ALIMXL সম্পর্কে",
      version: "সংস্করণ",
      tagline: "আপনার স্প্রেডশিট। আপনার সৃজনশীল ওয়ার্কস্পেস।",
      description: "ওয়ার্কবুক তৈরি করুন, টেমপ্লেট দেখুন এবং ছবি সম্পাদনা করুন।",
      attribution: "Smart Family IT Solutions World-এর একটি সফটওয়্যার পণ্য।",
      founder: "প্রতিষ্ঠাতা ও সিইও",
      address: "ঠিকানা",
      license: "লাইসেন্স",
      licensePending: "অপেক্ষমাণ",
      copyright: "সর্বস্বত্ব সংরক্ষিত।",
    },
    links: {
      heading: "লিঙ্ক",
      companySite: "কোম্পানির ওয়েবসাইট",
      appSite: "অ্যাপের ওয়েবসাইট",
      facebook: "ফেসবুক",
      youtube: "ইউটিউব",
      youtubeNote: "ALIMXL নিয়ে আলোচনা ও আপডেট",
    },
    data: {
      heading: "ডেটা ও সংরক্ষণ",
      items: [
        "আপনি লোকালি যে ওয়ার্কবুক সেভ করেন, তা এই ডিভাইসে আপনার ব্রাউজারের IndexedDB-তে থাকে।",
        "রিকভারি ড্রাফটও IndexedDB-তে থাকে। এটি আপনার নিজের সেভ বা এক্সপোর্ট করা ব্যাকআপের বিকল্প নয়।",
        "নিয়মিত ব্যাকআপ এক্সপোর্ট করুন। লোকাল সেভ আলাদা ব্যাকআপ নয়।",
      ],
    },
  },
};
