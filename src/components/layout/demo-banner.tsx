"use client";

import { useState } from "react";
import { Info, RotateCcw } from "lucide-react";
import { useSession } from "@/lib/auth/session-provider";
import { useDemoStore } from "@/lib/demo-store";
import { Button } from "@/components/ui/button";

export function DemoBanner() {
  const { mode } = useSession();
  const { resetDemo } = useDemoStore();
  const [confirming, setConfirming] = useState(false);

  if (mode === "supabase") return null;

  return (
    <div className="border-b border-line bg-panel-soft/90">
      <div className="container-page flex flex-wrap items-center justify-between gap-2 py-1.5">
        <p className="flex items-center gap-2 text-[0.6875rem] text-ink-faint">
          <Info className="size-3.5 shrink-0 text-primary" aria-hidden="true" />
          <span>
            <span className="font-semibold uppercase tracking-[0.1em] text-ink-soft">Demo mode</span>
            <span className="mx-1.5 text-line-strong">·</span>
            Synthetic data saved only in this browser
          </span>
        </p>
        {confirming ? (
          <span className="flex items-center gap-1.5">
            <span className="text-[0.6875rem] text-ink-soft">Erase local progress?</span>
            <Button
              size="sm"
              variant="secondary"
              onClick={() => {
                resetDemo();
                setConfirming(false);
              }}
              className="h-6 px-2 text-[0.6875rem]"
            >
              Confirm reset
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => setConfirming(false)}
              className="h-6 px-2 text-[0.6875rem]"
            >
              Cancel
            </Button>
          </span>
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[0.6875rem] font-medium text-ink-faint transition-colors hover:bg-panel hover:text-ink"
          >
            <RotateCcw className="size-3" aria-hidden="true" />
            Reset demo data
          </button>
        )}
      </div>
    </div>
  );
}
