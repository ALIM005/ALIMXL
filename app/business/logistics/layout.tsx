import type { ReactNode } from "react";
import LogisticsShell from "./logistics-shell";

export default function LogisticsLayout({ children }: { children: ReactNode }) {
  return <LogisticsShell>{children}</LogisticsShell>;
}
