import type { ReactNode } from "react";
import ProjectsShell from "./projects-shell";

export default function ProjectsLayout({ children }: { children: ReactNode }) {
  return <ProjectsShell>{children}</ProjectsShell>;
}
