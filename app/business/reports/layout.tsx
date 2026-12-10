import type { ReactNode } from "react";
import ReportsShell from "./reports-shell";

export default function ReportsLayout({ children }: { children: ReactNode }) {
  return <ReportsShell>{children}</ReportsShell>;
}
