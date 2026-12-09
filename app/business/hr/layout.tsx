import type { ReactNode } from "react";
import HrBar from "./hr-bar";

export default function HrLayout({ children }: { children: ReactNode }) {
  return (
    <>
      <HrBar />
      {children}
    </>
  );
}
