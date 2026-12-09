import type { ReactNode } from "react";
import BusinessNav from "./business-nav";

export default function BusinessLayout({ children }: { children: ReactNode }) {
  return (
    <>
      {children}
      <BusinessNav />
    </>
  );
}
