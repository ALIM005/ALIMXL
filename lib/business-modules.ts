export type BusinessModule = {
  slug: string;
  title: string;
  icon: string;
  desc: string;
  items: string[];
};

export const BUSINESS_MODULES: BusinessModule[] = [
  { slug: "accounting", title: "Accounting", icon: "📒", desc: "খাতা, জার্নাল, আয়-ব্যয় ও ব্যালেন্স", items: ["Chart of accounts", "Journal entries", "Income & expense", "Trial balance"] },
  { slug: "sales", title: "Sales", icon: "🧾", desc: "বিক্রয়, কোটেশন, ইনভয়েস ও কাস্টমার", items: ["Quotations", "Invoices", "Customers", "Payments received"] },
  { slug: "purchase", title: "Purchase", icon: "🛒", desc: "ক্রয়, সাপ্লায়ার ও পারচেজ অর্ডার", items: ["Purchase orders", "Suppliers", "Bills", "Payments made"] },
  { slug: "inventory", title: "Inventory", icon: "📦", desc: "পণ্য, গুদাম ও স্টক ইন/আউট", items: ["Products", "Stock in / out", "Warehouses", "Low-stock alerts"] },
  { slug: "hr", title: "HR", icon: "👥", desc: "কর্মী তথ্য, ছুটি ও নিয়োগ", items: ["Employee records", "Leave", "Recruitment", "Documents"] },
  { slug: "attendance", title: "Attendance", icon: "🕒", desc: "হাজিরা, শিফট ও ওভারটাইম", items: ["Daily attendance", "Shifts", "Overtime", "Monthly summary"] },
  { slug: "payroll", title: "Payroll", icon: "💰", desc: "বেতন, ভাতা, কর্তন ও পে-স্লিপ", items: ["Salary sheet", "Allowances & deductions", "Pay slips", "Advance"] },
  { slug: "crm", title: "CRM", icon: "🤝", desc: "লিড, ফলো-আপ ও ডিল", items: ["Leads", "Follow-ups", "Deals", "Contacts"] },
  { slug: "projects", title: "Projects", icon: "📋", desc: "প্রজেক্ট, টাস্ক ও সময়সীমা", items: ["Projects", "Tasks", "Deadlines", "Progress"] },
  { slug: "assets", title: "Assets", icon: "🏭", desc: "সম্পদ, অবচয় ও রক্ষণাবেক্ষণ", items: ["Asset register", "Depreciation", "Maintenance", "Assignment"] },
  { slug: "reports", title: "Reports", icon: "📊", desc: "বিক্রয়, লাভ-ক্ষতি, স্টক ও বেতন রিপোর্ট", items: ["Sales report", "Profit & loss", "Stock report", "Payroll report"] },
  { slug: "settings", title: "Business Settings", icon: "⚙️", desc: "কোম্পানি, ব্রাঞ্চ, ব্যবহারকারী ও রোল", items: ["Company profile", "Branches", "Users & roles", "Tax & currency"] },
  { slug: "production", title: "Production", icon: "🏗️", desc: "পরিকল্পনা, কাঁচামাল, মেশিন ও রক্ষণাবেক্ষণ", items: ["Production planning", "Raw materials", "Machine monitoring", "Maintenance & waste"] },
  { slug: "mfs", title: "MFS & Wallet", icon: "📱", desc: "bKash, Nagad, Rocket ও এজেন্ট লেনদেন", items: ["bKash / Nagad / Rocket", "Send money & cash in/out", "Commission", "Reconciliation"] },
  { slug: "security", title: "Security", icon: "🔐", desc: "ইউজার রোল, অডিট লগ ও অ্যাক্সেস কন্ট্রোল", items: ["User roles", "Audit logs", "API keys", "Access control"] },
  { slug: "ai-tools", title: "AI Tools", icon: "🤖", desc: "অ্যাসিস্ট্যান্ট, রিপোর্ট জেনারেটর ও পূর্বাভাস", items: ["AI assistant", "Report generator", "Voice command", "Prediction"] },
  { slug: "communication", title: "Communication", icon: "💬", desc: "SMS, নোটিফিকেশন ও ক্লায়েন্ট চ্যাট", items: ["SMS", "Notifications", "Client chat", "Social"] },
  { slug: "ecommerce", title: "E-Commerce", icon: "🛍️", desc: "অনলাইন শপ, অর্ডার ও ডেলিভারি", items: ["Online shop", "Orders", "Delivery", "Customer reviews"] },
  { slug: "logistics", title: "Logistics", icon: "🚚", desc: "ডেলিভারি ট্র্যাকিং, লাইভ স্টক ও গুদাম", items: ["Delivery tracking", "Live stock tracking", "Warehouse", "QR / barcode scanner"] },
  { slug: "support", title: "Support", icon: "🛟", desc: "হেল্প সেন্টার, যোগাযোগ ও অ্যাক্টিভিটি লগ", items: ["Help center", "Contact", "Activity logs", "Notifications"] },
  { slug: "pharmacy", title: "Pharmacy", icon: "💊", desc: "মেডিসিন স্টক, বিক্রয়, মেয়াদ ও ই-প্রেসক্রিপশন", items: ["Medicine stock", "Sales / POS", "Expiry tracking", "ePrescription"] },
  { slug: "zakat", title: "Zakat Management", icon: "🕌", desc: "যাকাত হিসাব, দাতা-গ্রহীতা ও বিতরণ", items: ["Zakat calculation", "Nisab", "Donors & recipients", "Distribution records"] },
  { slug: "time-sheet", title: "Time Sheet", icon: "⏱️", desc: "দৈনিক ও মাসিক টাইমশিট, ঘণ্টা ও ওভারটাইম", items: ["Daily time sheet", "Monthly time sheet", "Hours & overtime", "Print / export"] },
  { slug: "salary-sheet", title: "Salary Sheet", icon: "🧮", desc: "মাসিক বেতন-শিট, ভাতা, কর্তন ও নিট বেতন", items: ["Monthly salary sheet", "Allowances & deductions", "Net salary", "Print / export"] },
];

export function findBusinessModule(slug: string): BusinessModule | undefined {
  return BUSINESS_MODULES.find((m) => m.slug === slug);
}
