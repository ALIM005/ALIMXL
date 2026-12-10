import type { ReactNode } from "react";
import CommunicationShell from "./communication-shell";

export default function CommunicationLayout({ children }: { children: ReactNode }) {
  return <CommunicationShell>{children}</CommunicationShell>;
}
