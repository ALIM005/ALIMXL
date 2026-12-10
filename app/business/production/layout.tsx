import type { ReactNode } from "react";
import ProductionShell from "./production-shell";

export default function ProductionLayout({ children }: { children: ReactNode }) {
  return <ProductionShell>{children}</ProductionShell>;
}
