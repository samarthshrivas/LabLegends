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
  const next = clamp(base + amount, spec?.min ?? -Infinity, spec?.max ?? Infinity);
  onParameterChange?.(id, Number(next.toFixed(spec?.decimals ?? 2)));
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

export function PlusBadge({ x, y, symbol = "+" }: { x: number; y: number; symbol?: string }) {
  return (
    <g className="stage-bob">
      <circle
        className="stage-hotspot-ring"
        cx={x}
        cy={y}
        r="11"
        fill="var(--canvas-deep)"
        stroke="var(--gold)"
        strokeOpacity="0.6"
        strokeDasharray="3 3"
      />
      <circle cx={x} cy={y} r="7.5" fill="var(--gold)" />
      <text x={x} y={y + 3.5} textAnchor="middle" fontSize="11" fontWeight="700" fill="var(--gold-ink)">
        {symbol}
      </text>
    </g>
  );
}

export function StageGrid() {
  return (
    <g stroke="var(--line)" strokeWidth="1" strokeDasharray="2 7">
      {[40, 80, 120, 160, 200].map((y) => (
        <line key={y} x1="0" y1={y} x2="520" y2={y} />
      ))}
    </g>
  );
}

export function StageTip({ text }: { text: string }) {
  return (
    <text x="12" y="242" fontSize="10" fill="var(--ink-faint)">
      {text}
    </text>
  );
}
