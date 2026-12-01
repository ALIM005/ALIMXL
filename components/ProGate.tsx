"use client";

import { useState, type ReactNode } from "react";
import { usePlan } from "../lib/use-plan";
import ProBadge from "./ProBadge";
import UpgradeDialog from "./UpgradeDialog";

interface ProGateProps {
  featureId: string;
  children: ReactNode;
  showBadge?: boolean;
}

/**
 * Wrap a button/menu item. Allowed -> renders children untouched.
 * Locked -> any click or Enter/Space is intercepted and the upgrade dialog opens.
 */
export default function ProGate({ featureId, children, showBadge = true }: ProGateProps) {
  const { hasFeature } = usePlan();
  const [open, setOpen] = useState(false);

  if (hasFeature(featureId)) return <>{children}</>;

  const block = (event: { preventDefault: () => void; stopPropagation: () => void }) => {
    event.preventDefault();
    event.stopPropagation();
    setOpen(true);
  };

  return (
    <>
      <span
        className="inline-flex items-center gap-1"
        onClickCapture={block}
        onKeyDownCapture={(event) => {
          if (event.key === "Enter" || event.key === " ") block(event);
        }}
      >
        {children}
        {showBadge ? <ProBadge /> : null}
      </span>
      <UpgradeDialog open={open} featureId={featureId} onClose={() => setOpen(false)} />
    </>
  );
}
