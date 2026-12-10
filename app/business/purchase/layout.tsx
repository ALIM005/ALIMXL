import type { ReactNode } from "react";
import PurchaseShell from "./purchase-shell";

export default function PurchaseLayout({ children }: { children: ReactNode }) {
  return <PurchaseShell>{children}</PurchaseShell>;
}
