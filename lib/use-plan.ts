"use client";

import { useCallback, useMemo } from "react";
import { getProFeature, type ProFeature } from "./plans";
import { useLicense } from "./use-license";

export type PlanName = "free" | "pro";

/**
 * Feature access rules:
 * - Not listed in PRO_FEATURES      -> Free, always allowed.
 * - Listed but ready: false         -> not sold yet, never locked.
 * - Listed and ready: true          -> allowed only with a valid Pro license.
 * - While the license is loading    -> allowed (avoids a lock flash on startup).
 */
export function usePlan() {
  const { state, ready, isPro, refresh } = useLicense();

  const hasFeature = useCallback(
    (featureId: string): boolean => {
      const feature = getProFeature(featureId);
      if (!feature) return true;
      if (!feature.ready) return true;
      if (!ready) return true;
      return isPro;
    },
    [ready, isPro],
  );

  const requireFeature = useCallback(
    (featureId: string, onLocked?: (feature: ProFeature) => void): boolean => {
      if (hasFeature(featureId)) return true;
      const feature = getProFeature(featureId);
      if (feature && onLocked) onLocked(feature);
      return false;
    },
    [hasFeature],
  );

  return useMemo(
    () => ({
      ready,
      isPro,
      plan: (isPro ? "pro" : "free") as PlanName,
      status: state.status,
      expired: state.status === "expired",
      expiresAt: state.expiresAt,
      daysLeft: state.daysLeft,
      hasFeature,
      requireFeature,
      refresh,
    }),
    [ready, isPro, state.status, state.expiresAt, state.daysLeft, hasFeature, requireFeature, refresh],
  );
}
