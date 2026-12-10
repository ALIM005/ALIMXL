import type { ReactNode } from "react";
import PayrollShell from "./payroll-shell";

export default function PayrollLayout({ children }: { children: ReactNode }) {
  return <PayrollShell>{children}</PayrollShell>;
}
