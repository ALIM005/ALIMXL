import type { ReactNode } from "react";
import SupportShell from "./support-shell";

export default function SupportLayout({ children }: { children: ReactNode }) {
  return <SupportShell>{children}</SupportShell>;
}
