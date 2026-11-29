"use client";

import { useCallback, useEffect, useState } from "react";
import { FREE_STATE, readLicenseState, type LicenseState } from "./license";

/** `isPro` is true only while a correctly signed, unexpired license is stored in this browser. */
export function useLicense() {
  const [state, setState] = useState<LicenseState>(FREE_STATE);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(async () => {
    setState(await readLicenseState());
    setReady(true);
  }, []);

  useEffect(() => {
    let cancelled = false;
    readLicenseState().then((next) => {
      if (!cancelled) {
        setState(next);
        setReady(true);
      }
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return { state, ready, isPro: state.status === "valid", refresh, setState };
}
