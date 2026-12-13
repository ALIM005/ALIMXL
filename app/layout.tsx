import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";

import OfflineSetup from "../components/OfflineSetup";
import SettingsProvider from "../components/SettingsProvider";
import SiteTracker from "../components/SiteTracker";

import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.alimxl.app"),

  title: "ALIMXL | Spreadsheet, Business ERP, IELTS & AI Workspace",

  description:
    "ALIMXL is a web workspace with spreadsheets, business modules (accounting, HR, payroll, inventory, logistics, MFS, CRM), IELTS practice, a photo studio and a Bangla voice AI assistant. Each sheet supports up to 2,000,000 rows and 100,000 columns.",

  keywords: [
    "ALIMXL",
    "spreadsheet",
    "business ERP",
    "accounting software",
    "HR and payroll",
    "inventory management",
    "IELTS practice",
    "Bangla AI assistant",
    "photo studio",
  ],

  creator: "Smart Family IT Solutions World",

  openGraph: {
    type: "website",
    url: "/",
    siteName: "ALIMXL",
    title: "ALIMXL | Spreadsheet, Business ERP, IELTS & AI Workspace",
    description:
      "Spreadsheets, business tools, IELTS practice, a photo studio and a Bangla voice AI assistant in one workspace.",
  },

  twitter: {
    card: "summary",
    title: "ALIMXL | Spreadsheet, Business ERP, IELTS & AI Workspace",
    description:
      "Spreadsheets, business tools, IELTS practice, a photo studio and a Bangla voice AI assistant in one workspace.",
  },

  applicationName: "ALIMXL",

  icons: {
    icon: [
      {
        url: "/favicon.ico",
        sizes: "32x32",
      },
    ],
  },

  appleWebApp: {
    capable: true,
    title: "ALIMXL",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,

  themeColor: "#106ebe",
};

const JSON_LD = {
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  name: "ALIMXL",
  url: "https://www.alimxl.app",
  applicationCategory: "BusinessApplication",
  operatingSystem: "Web",
  softwareVersion: "10.0.0",
  description:
    "Web workspace with spreadsheets, business modules (accounting, HR, payroll, inventory, logistics, MFS, CRM), IELTS practice, a photo studio and a Bangla voice AI assistant.",
  featureList: [
    "Up to 2,000,000 data rows and 100,000 columns per sheet",
    "Works in laptop and mobile web browsers",
    "Install as an app with offline spreadsheet use",
    "Business modules: accounting, HR, payroll, inventory, logistics, MFS, CRM",
    "IELTS practice, photo studio and a Bangla voice AI assistant",
  ],
  publisher: {
    "@type": "Organization",
    name: "Smart Family IT Solutions World",
  },
};

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({
  children,
}: Readonly<RootLayoutProps>) {
  return (
    <html lang="en">
      <body>
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(JSON_LD).replace(/</g, "\\u003c"),
          }}
        />
        <SettingsProvider>
          {children}

          <OfflineSetup />
          <SiteTracker />
        </SettingsProvider>
      </body>
    </html>
  );
}