import type { ReactNode } from "react";
import AccountingShell from "./accounting-shell";

export default function AccountingLayout({ children }: { children: ReactNode }) {
  return <AccountingShell>{children}</AccountingShell>;
}
