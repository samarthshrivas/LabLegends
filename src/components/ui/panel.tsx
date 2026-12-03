import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface PanelProps extends HTMLAttributes<HTMLDivElement> {
  tone?: "default" | "soft" | "raised";
  interactive?: boolean;
}

export function Panel({ tone = "default", interactive = false, className, ...props }: PanelProps) {
  return (
    <div
      className={cn(
        tone === "soft" ? "panel-flat" : "panel",
        tone === "raised" && "shadow-float",
        interactive &&
          "transition-colors duration-200 hover:border-line-strong hover:bg-panel-strong/40",
        className,
      )}
      {...props}
    />
  );
}

export function PanelHeader({
  eyebrow,
  title,
  description,
  action,
  className,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-start justify-between gap-3", className)}>
      <div className="min-w-0 space-y-1">
        {eyebrow ? (
          <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
            {eyebrow}
          </p>
        ) : null}
        <h2 className="text-base font-semibold text-ink sm:text-[1.0625rem]">{title}</h2>
        {description ? <p className="max-w-prose text-xs leading-relaxed text-ink-soft sm:text-sm">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
