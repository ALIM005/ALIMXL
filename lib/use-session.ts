"use client";

import { useEffect, useState } from "react";

export type SessionUser = { id: string; email: string; name: string };

/**
 * Reads the signed-in ALIMXL account (if any).
 * undefined = still checking, null = nobody is signed in.
 * Only runs while `enabled` is true, so the Free edition never calls the server by itself.
 */
export function useSessionUser(enabled: boolean): SessionUser | null | undefined {
  const [user, setUser] = useState<SessionUser | null | undefined>(undefined);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    fetch("/api/auth/me", { cache: "no-store" })
      .then((response) => response.json())
      .then((data: { user?: SessionUser | null }) => {
        if (!cancelled) setUser(data.user ?? null);
      })
      .catch(() => {
        if (!cancelled) setUser(null);
      });
    return () => {
      cancelled = true;
    };
  }, [enabled]);

  return user;
}
