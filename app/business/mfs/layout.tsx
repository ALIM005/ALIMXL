import type { ReactNode } from "react";
import MfsShell from "./mfs-shell";

export default function MfsLayout({ children }: { children: ReactNode }) {
  return <MfsShell>{children}</MfsShell>;
}
