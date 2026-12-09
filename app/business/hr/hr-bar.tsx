"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

export default function HrBar() {
  const pathname = usePathname();
  if (!pathname || pathname === "/business/hr") return null;
  return (
    <div className="border-b border-[#D9E6DC] bg-white px-4 py-2">
      <Link
        href="/business/hr"
        className="text-sm font-semibold hover:underline"
        style={{ color: "#006B2D", WebkitTextFillColor: "#006B2D" }}
      >
        ← HR ম্যানেজমেন্ট
      </Link>
    </div>
  );
}
