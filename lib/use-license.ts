"use client";

import { useCallback, useEffect, useState } from "react";
import { FREE_STATE, LICENSE_CHANGED_EVENT, readLicenseState, type LicenseState } from "./license";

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

  // Keep every open hook in step: this tab (custom event) and other tabs (storage event).
  useEffect(() => {
    const onChange = () => void refresh();
    window.addEventListener(LICENSE_CHANGED_EVENT, onChange);
    window.addEventListener("storage", onChange);
    return () => {
      window.removeEventListener(LICENSE_CHANGED_EVENT, onChange);
      window.removeEventListener("storage", onChange);
    };
  }, [refresh]);

  return { state, ready, isPro: state.status === "valid", refresh, setState };
}
