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
];

export function findBusinessModule(slug: string): BusinessModule | undefined {
  return BUSINESS_MODULES.find((m) => m.slug === slug);
}
