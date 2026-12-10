import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About ALIMXL: Specifications, Modules and Limits",
  description:
    "ALIMXL specifications: each sheet supports up to 2,000,000 data rows and 100,000 columns. Modules include business tools, IELTS practice, a photo studio and a Bangla voice AI assistant.",
  alternates: { canonical: "/about" },
};

interface Spec {
  label: string;
  value: string;
}

const SPECS: Spec[] = [
  { label: "Rows per sheet", value: "Up to 2,000,000 data rows. The grid keeps 11 extra rows beyond 2,000,000, so a full 2,000,000-row entry or import does not fail." },
  { label: "Columns per sheet", value: "Up to 100,000 columns." },
  { label: "Platforms", value: "Runs in laptop and mobile web browsers. Chrome and Edge can install it as an app with offline spreadsheet use." },
  { label: "File formats", value: "Import and export of .xlsx and CSV files, direct PDF export, print preview and print with page setup." },
  { label: "Languages", value: "English, Bangla and Arabic. Numbers can be shown in International, Lakh-Crore, Bangla or Arabic style." },
  { label: "Known limitation", value: "HTML printing of a 100,000-row sheet takes about 13 minutes. Faster large printing is in progress." },
];

const MODULES: Spec[] = [
  { label: "Spreadsheet workspace", value: "Workbooks, formulas, templates, charts, find and replace, freeze panes, split window and recovery drafts." },
  { label: "ALIMXL Business", value: "Accounting, assets, attendance, HR, payroll, inventory, logistics, purchase, sales, e-commerce, production, projects, time sheets, CRM, MFS, communication, pharmacy, zakat, reports, security and support." },
  { label: "ALIMXL IELTS", value: "IELTS practice." },
  { label: "ALIMXL Write", value: "Document writing." },
  { label: "Photo Studio", value: "Image editing and export." },
  { label: "AI assistant", value: "A Bangla, English and Arabic voice and text assistant that helps with spreadsheet work and answers questions about the software." },
];

const box = { margin: "0 0 12px", padding: "12px 14px", border: "1px solid #d6e4d9", borderRadius: 10, background: "#f6fbf7" } as const;

function Rows({ items }: { items: Spec[] }) {
  return (
    <div>
      {items.map((item) => (
        <div key={item.label} style={box}>
          <strong>{item.label}</strong>
          <p style={{ margin: "4px 0 0" }}>{item.value}</p>
        </div>
      ))}
    </div>
  );
}

export default function AboutPage() {
  return (
    <main
      style={{
        position: "fixed",
        inset: 0,
        overflowY: "auto",
        background: "#ffffff",
        color: "#12301c",
        fontFamily: "system-ui, -apple-system, Segoe UI, Roboto, Arial, sans-serif",
        lineHeight: 1.6,
      }}
    >
      <article style={{ maxWidth: 860, margin: "0 auto", padding: "32px 20px 64px" }}>
        <h1 style={{ fontSize: 32, margin: "0 0 8px" }}>About ALIMXL</h1>
        <p>
          ALIMXL is a web workspace with spreadsheets, business modules, IELTS practice, a photo studio and a Bangla voice AI assistant. It is a product of Smart Family IT Solutions World.
        </p>

        <h2>Specifications</h2>
        <Rows items={SPECS} />

        <h2>Modules</h2>
        <Rows items={MODULES} />

        <h2>Company</h2>
        <p>
          Product: ALIMXL. Company: Smart Family IT Solutions World. Founder and CEO: H. M. Alim Uddin. Website: <a href="https://www.alimxl.app">https://www.alimxl.app</a>. Company website: <a href="https://smartfamilyitsolutionsworld.com">https://smartfamilyitsolutionsworld.com</a>. Contact: <a href="mailto:smartfamilyitsolutionsworld@gmail.com">smartfamilyitsolutionsworld@gmail.com</a>.
        </p>

        <h2>Important notes</h2>
        <p>
          For important financial or business work, verify calculation results and keep regular separate backups. A local save is not an independent backup.
        </p>

        <p style={{ marginTop: 32 }}>
          <Link href="/">Open ALIMXL</Link>
        </p>
      </article>
    </main>
  );
}
