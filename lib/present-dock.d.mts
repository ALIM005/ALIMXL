export interface DockPanel {
  id: string;
  label: string;
  ready: boolean;
}
export const DOCK_PANELS: DockPanel[];
export const DEFAULT_PANEL: string;
export function readyPanels(): DockPanel[];
export function normalizePanel(id: unknown): string;
export function nextPanel(current: string, delta: number): string;
