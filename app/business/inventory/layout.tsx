import type { ReactNode } from "react";
import InventoryShell from "./inventory-shell";

export default function InventoryLayout({ children }: { children: ReactNode }) {
  return <InventoryShell>{children}</InventoryShell>;
}
