"use client";

import { useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, Compass, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { cn } from "@/lib/utils";

const TOUR_STORAGE_KEY = "lablegends.lab-tour.dismissed";
const TOUR_EVENT_NAME = "lablegends:lab-tour-dismissed";

export interface LabTourStep {
  id: string;
  selector: string;
  title: string;
  body: string;
  mobileSection: "notebook" | "stage" | "analysis";
}

export const LAB_TOUR_STEPS: LabTourStep[] = [
  {
    id: "hypothesis",
    selector: '[data-tour="hypothesis"]',
    mobileSection: "notebook",
    title: "1. Commit to a hypothesis first",
    body: "Start here by predicting what will change and explaining why. The Run button unlocks as soon as both fields are filled — wrong-but-testable predictions never lose points.",
  },
  {
    id: "stage",
    selector: '[data-tour="stage"]',
    mobileSection: "stage",
    title: "2. Inspect the 2D apparatus",
    body: "Interact directly with the virtual lab bench. Click quick presets, steppers, or hotspots on the stage to preview how the system behaves.",
  },
  {
    id: "controls",
    selector: '[data-tour="controls"]',
    mobileSection: "stage",
    title: "3. Run a controlled trial",
    body: "Adjust one variable with sliders or exact numbers while holding others steady, then click Run experiment to record an official trial.",
  },
  {
    id: "analysis",
    selector: '[data-tour="analysis"]',
    mobileSection: "analysis",
    title: "4. Compare readings, curves & logs",
    body: "Switch between Readings, the model response Curve, and your full trial Log to spot patterns and quote exact values.",
  },
  {
    id: "conclusion",
    selector: '[data-tour="conclusion"]',
    mobileSection: "notebook",
    title: "5. Defend your claim with evidence",
    body: "Cite measured numbers from your runs to support or revise your prediction, then submit for instant rubric feedback.",
  },
  {
    id: "hints",
    selector: '[data-tour="hints"]',
    mobileSection: "notebook",
    title: "6. Use hints & retries freely",
    body: "Stuck on a concept? Reveal progressive hints anytime — hints and unlimited retries never cost XP.",
  },
];

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(TOUR_EVENT_NAME, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(TOUR_EVENT_NAME, onChange);
  };
}

function getDismissedSnapshot(): boolean {
  try {
    return window.localStorage.getItem(TOUR_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

function getServerDismissedSnapshot(): boolean {
  return true;
}

export function useLabTourDismissed(): boolean {
  return useSyncExternalStore(subscribe, getDismissedSnapshot, getServerDismissedSnapshot);
}

export function setLabTourDismissed(dismissed: boolean): void {
  try {
    if (dismissed) {
      window.localStorage.setItem(TOUR_STORAGE_KEY, "1");
    } else {
      window.localStorage.removeItem(TOUR_STORAGE_KEY);
    }
  } catch {
    // Storage may be blocked; in-memory state still works cleanly.
  }
  window.dispatchEvent(new Event(TOUR_EVENT_NAME));
}

interface SpotRect {
  top: number;
  left: number;
  width: number;
  height: number;
  viewportW: number;
  viewportH: number;
}

/** Step-by-step spotlight coachmark tour highlighting real LabWorkspace features. */
export function LabTour({
  open,
  stepIndex,
  onStepChange,
  onSkip,
}: {
  open: boolean;
  stepIndex: number;
  onStepChange: (nextIndex: number) => void;
  onSkip: () => void;
}) {
  const reduced = usePrefersReducedMotion();
  const [rect, setRect] = useState<SpotRect | null>(null);
  const currentStep = LAB_TOUR_STEPS[stepIndex] ?? LAB_TOUR_STEPS[0];
  const isLast = stepIndex >= LAB_TOUR_STEPS.length - 1;

  // Measure target rect + scroll cleanly into view when open or step changes.
  useLayoutEffect(() => {
    if (!open) return;

    const scrollAndMeasure = (shouldScroll: boolean) => {
      const target = document.querySelector<HTMLElement>(currentStep.selector);
      if (!target) {
        setRect(null);
        return;
      }
      if (shouldScroll) {
        target.scrollIntoView({
          behavior: reduced ? "auto" : "smooth",
          block: "center",
          inline: "nearest",
        });
      }
      const box = target.getBoundingClientRect();
      setRect({
        top: Math.max(8, box.top - 6),
        left: Math.max(8, box.left - 6),
        width: Math.min(window.innerWidth - 16, box.width + 12),
        height: box.height + 12,
        viewportW: window.innerWidth,
        viewportH: window.innerHeight,
      });
    };

    const raf = window.requestAnimationFrame(() => scrollAndMeasure(true));
    const timer = window.setTimeout(() => scrollAndMeasure(false), 260);
    const onViewportChange = () => scrollAndMeasure(false);

    window.addEventListener("resize", onViewportChange);
    window.addEventListener("scroll", onViewportChange, true);

    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(timer);
      window.removeEventListener("resize", onViewportChange);
      window.removeEventListener("scroll", onViewportChange, true);
    };
  }, [open, currentStep.selector, reduced]);

  // Keyboard navigation: Escape dismisses tour; Left/Right arrows move steps.
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onSkip();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onSkip]);

  if (!open) return null;

  // Compute safe popover placement near the spotlight cutout without clipping.
  const isCompactViewport = (rect?.viewportW ?? 1024) < 640;
  let cardStyle: React.CSSProperties;

  if (!rect || isCompactViewport) {
    cardStyle = {
      left: "12px",
      right: "12px",
      bottom: "12px",
    };
  } else {
    const cardW = 360;
    const estCardH = 232;
    const spaceBelow = rect.viewportH - (rect.top + rect.height);
    const spaceAbove = rect.top;
    const spaceRight = rect.viewportW - (rect.left + rect.width);

    let top = rect.top + rect.height + 14;
    let left = Math.min(rect.viewportW - cardW - 16, Math.max(16, rect.left));

    if (spaceBelow >= estCardH + 20) {
      top = rect.top + rect.height + 14;
    } else if (spaceAbove >= estCardH + 20) {
      top = Math.max(16, rect.top - estCardH - 14);
    } else if (spaceRight >= cardW + 24) {
      top = Math.min(rect.viewportH - estCardH - 16, Math.max(16, rect.top));
      left = rect.left + rect.width + 14;
    } else if (rect.left >= cardW + 24) {
      top = Math.min(rect.viewportH - estCardH - 16, Math.max(16, rect.top));
      left = rect.left - cardW - 14;
    } else {
      top = Math.max(16, rect.viewportH - estCardH - 16);
    }

    cardStyle = {
      top: `${top}px`,
      left: `${left}px`,
      width: `${cardW}px`,
    };
  }

  return (
    <div
      className="fixed inset-0 z-50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="lab-tour-title"
      aria-describedby="lab-tour-body"
    >
      {/* Clickable backdrop when target isn't clipped */}
      {!rect ? <div className="fixed inset-0 bg-black/65" onClick={onSkip} aria-hidden="true" /> : null}

      {/* Highlight cutout around active feature */}
      {rect ? (
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none fixed rounded-xl border-2 border-primary shadow-[0_0_0_9999px_rgba(6,10,16,0.68)]",
            !reduced && "transition-all duration-200",
          )}
          style={{
            top: `${rect.top}px`,
            left: `${rect.left}px`,
            width: `${rect.width}px`,
            height: `${rect.height}px`,
          }}
        />
      ) : null}

      {/* Coachmark card */}
      <div
        className="fixed z-10 rounded-xl border border-line-strong bg-panel p-4 shadow-[var(--shadow-float)] sm:p-5"
        style={cardStyle}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="inline-flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-primary">
            <Compass className="size-3.5" aria-hidden="true" />
            <span>
              Lab walkthrough · {stepIndex + 1} / {LAB_TOUR_STEPS.length}
            </span>
          </div>
          <button
            type="button"
            onClick={onSkip}
            aria-label="Skip tutorial"
            className="-mr-1 -mt-1 rounded-md p-1 text-ink-faint transition-colors hover:bg-panel-soft hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>

        <h2 id="lab-tour-title" className="mt-2.5 text-base font-semibold text-ink">
          {currentStep.title}
        </h2>
        <p id="lab-tour-body" className="mt-1.5 text-xs leading-relaxed text-ink-soft sm:text-sm">
          {currentStep.body}
        </p>

        {/* Progress dots */}
        <div className="mt-4 flex items-center gap-1.5" aria-hidden="true">
          {LAB_TOUR_STEPS.map((step, idx) => (
            <span
              key={step.id}
              className={cn(
                "h-1.5 rounded-full transition-all",
                idx === stepIndex ? "w-5 bg-primary" : idx < stepIndex ? "w-2 bg-primary/45" : "w-2 bg-line-strong",
              )}
            />
          ))}
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3">
          <button
            type="button"
            onClick={onSkip}
            className="text-xs font-medium text-ink-faint transition-colors hover:text-ink"
          >
            Skip tutorial
          </button>

          <div className="flex items-center gap-2">
            {stepIndex > 0 ? (
              <Button variant="outline" size="sm" onClick={() => onStepChange(stepIndex - 1)}>
                <ArrowLeft className="size-3.5" aria-hidden="true" />
                Back
              </Button>
            ) : null}

            {isLast ? (
              <Button variant="primary" size="sm" onClick={onSkip}>
                Finish tour
              </Button>
            ) : (
              <Button variant="primary" size="sm" onClick={() => onStepChange(stepIndex + 1)}>
                Next
                <ArrowRight className="size-3.5" aria-hidden="true" />
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
