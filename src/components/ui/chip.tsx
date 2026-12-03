import type { HTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export type ChipTone =
  | "neutral"
  | "primary"
  | "accent"
  | "gold"
  | "positive"
  | "negative"
  | "physics"
  | "chemistry"
  | "biology";

const TONES: Record<ChipTone, string> = {
  neutral: "border-line bg-panel-soft text-ink-soft",
  primary: "border-primary/25 bg-primary-soft text-primary",
  accent: "border-accent/25 bg-accent-soft text-accent",
  gold: "border-gold/25 bg-gold-soft text-gold",
  positive: "border-positive/25 bg-positive-soft text-positive",
  negative: "border-negative/25 bg-negative-soft text-negative",
  physics: "border-physics/25 bg-physics/10 text-physics",
  chemistry: "border-chemistry/25 bg-chemistry/10 text-chemistry",
  biology: "border-biology/25 bg-biology/10 text-biology",
};

export interface ChipProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: ChipTone;
}

export function Chip({ tone = "neutral", className, ...props }: ChipProps) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-[0.6875rem] font-medium capitalize tracking-wide",
        TONES[tone],
        className,
      )}
      {...props}
    />
  );
}

export const SUBJECT_TONE: Record<"physics" | "chemistry" | "biology", ChipTone> = {
  physics: "physics",
  chemistry: "chemistry",
  biology: "biology",
};
