export const ACTIVITY_KEY = "alimxl.activity.v1";
export const SUPPORT_EMAIL = "smartfamilyitsolutionsworld@gmail.com";

export interface ActivityEntry {
  id: string;
  time: string;
  module: string;
  action: string;
}

export function logActivity(module: string, action: string) {
  try {
    const raw = localStorage.getItem(ACTIVITY_KEY);
    const list: ActivityEntry[] = raw ? (JSON.parse(raw) as ActivityEntry[]) : [];
    list.unshift({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      time: new Date().toISOString(),
      module,
      action,
    });
    localStorage.setItem(ACTIVITY_KEY, JSON.stringify(list.slice(0, 500)));
  } catch {
    /* storage unavailable */
  }
}
