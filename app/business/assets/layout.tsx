import type { ReactNode } from "react";
import AssetsShell from "./assets-shell";

export default function AssetsLayout({ children }: { children: ReactNode }) {
  return <AssetsShell>{children}</AssetsShell>;
}
