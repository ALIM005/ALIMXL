import type { ReactNode } from "react";
import TimeSheetShell from "./time-sheet-shell";

export default function TimeSheetLayout({ children }: { children: ReactNode }) {
  return <TimeSheetShell>{children}</TimeSheetShell>;
}
