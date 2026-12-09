import type { ReactNode } from "react";
import HrShell from "./hr-shell";

export default function HrLayout({ children }: { children: ReactNode }) {
  return <HrShell>{children}</HrShell>;
}
