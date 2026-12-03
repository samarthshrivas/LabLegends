"use client";

import type { ReactNode } from "react";
import { clamp, formatValue } from "@/lib/utils";
import type { ExperimentRun, ParameterSpec } from "@/types/domain";

export interface StageProps {
  parameters: Record<string, number>;
  observations: { id: string; value: number | string; unit?: string }[];
  specs?: ParameterSpec[];
  runs?: ExperimentRun[];
  onParameterChange?: (id: string, value: number) => void;
}

export function readObservationText(
  observations: StageProps["observations"],
  id: string,
  decimals = 2,
): string {
  const found = observations.find((item) => item.id === id);
  if (!found) return "—";
  if (typeof found.value === "number") {
    return `${formatValue(found.value, decimals)} ${found.unit ?? ""}`.trim();
  }
  return String(found.value);
}

export function bumpParameter(
  id: string,
  amount: number,
  parameters: Record<string, number>,
  specs: ParameterSpec[],
  onParameterChange?: (id: string, value: number) => void,
) {
  const spec = specs.find((item) => item.id === id);
  const base = parameters[id] ?? spec?.defaultValue ?? 0;
  const decimals = spec?.decimals ?? 2;
  const next = clamp(base + amount, spec?.min ?? -Infinity, spec?.max ?? Infinity);
  onParameterChange?.(id, Number(next.toFixed(decimals)));
}

export function InteractiveGroup({
  label,
  onActivate,
  children,
}: {
  label: string;
  onActivate: () => void;
  children: ReactNode;
}) {
  return (
    <g
      className="stage-hotspot"
      role="button"
      tabIndex={0}
      aria-label={label}
      onClick={onActivate}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          onActivate();
        }
      }}
    >
      <title>{label}</title>
      {children}
    </g>
  );
}

export function PlusBadge({
  x,
  y,
  symbol = "+",
  tone = "primary",
}: {
  x: number;
  y: number;
  symbol?: string;
  tone?: "primary" | "gold" | "accent" | "biology" | "chemistry";
}) {
  const strokeVar =
    tone === "gold"
      ? "var(--gold)"
      : tone === "accent"
        ? "var(--accent)"
        : tone === "biology"
          ? "var(--biology)"
          : tone === "chemistry"
            ? "var(--chemistry)"
            : "var(--primary)";

  return (
    <g>
      <circle
        className="stage-hotspot-ring"
        cx={x}
        cy={y}
        r="10"
        fill="var(--stage-hotspot-bg)"
        stroke={strokeVar}
        strokeWidth="1.5"
      />
      <text
        x={x}
        y={y + 3.8}
        textAnchor="middle"
        fontSize="12"
        fontWeight="700"
        fill={strokeVar}
      >
        {symbol}
      </text>
    </g>
  );
}

export function StageGrid({ width = 560, height = 270 }: { width?: number; height?: number }) {
  return (
    <g>
      <rect x="0" y="0" width={width} height={height} rx="8" fill="var(--stage-surface)" />
      <g stroke="var(--stage-grid)" strokeWidth="1">
        {[54, 108, 162, 216].map((y) => (
          <line key={`h-${y}`} x1="0" y1={y} x2={width} y2={y} />
        ))}
        {[80, 160, 240, 320, 400, 480].map((x) => (
          <line key={`v-${x}`} x1={x} y1="0" x2={x} y2={height} />
        ))}
      </g>
    </g>
  );
}

export function StageDefs() {
  return (
    <defs>
      <linearGradient id="glass-shine" x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" stopColor="var(--stage-glass-shine)" stopOpacity="0.45" />
        <stop offset="22%" stopColor="var(--stage-glass-shine)" stopOpacity="0.08" />
        <stop offset="85%" stopColor="var(--stage-glass-shine)" stopOpacity="0" />
        <stop offset="100%" stopColor="var(--stage-glass-shine)" stopOpacity="0.22" />
      </linearGradient>
    </defs>
  );
}

export function StageToolbar({
  tip,
  children,
}: {
  tip: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-line px-1 pt-2.5">
      <p className="text-xs text-ink-faint">{tip}</p>
      {children ? <div className="flex flex-wrap items-center gap-1.5">{children}</div> : null}
    </div>
  );
}
