"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

export interface ChartPoint {
  x: number;
  y: number;
}

export interface LineChartProps {
  data: ChartPoint[];
  ariaLabel: string;
  xLabel: string;
  yLabel: string;
  unitX?: string;
  unitY?: string;
  tone?: "primary" | "accent" | "physics" | "chemistry" | "biology";
  highlight?: ChartPoint;
  markers?: ChartPoint[];
  height?: number;
  formatX?: (value: number) => string;
  formatY?: (value: number) => string;
  className?: string;
}

const TONE_TEXT: Record<NonNullable<LineChartProps["tone"]>, string> = {
  primary: "text-primary",
  accent: "text-accent",
  physics: "text-physics",
  chemistry: "text-chemistry",
  biology: "text-biology",
};

const WIDTH = 640;
const HEIGHT = 300;
const PAD = { top: 22, right: 24, bottom: 48, left: 60 };

function defaultFormat(value: number): string {
  if (Math.abs(value) >= 100) return value.toFixed(0);
  if (Math.abs(value) >= 10) return value.toFixed(1);
  return value.toFixed(2);
}

function ticks(min: number, max: number, count: number): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max) || max === min) return [min];
  return Array.from({ length: count + 1 }, (_, index) => min + ((max - min) / count) * index);
}

export function LineChart({
  data,
  ariaLabel,
  xLabel,
  yLabel,
  unitX,
  unitY,
  tone = "primary",
  highlight,
  markers,
  height,
  formatX = defaultFormat,
  formatY = defaultFormat,
  className,
}: LineChartProps) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const points = data.filter((point) => Number.isFinite(point.x) && Number.isFinite(point.y));

  if (points.length < 2) {
    return (
      <p className={cn("rounded-lg border border-dashed border-line px-4 py-8 text-center text-sm text-ink-faint", className)}>
        Not enough data to plot yet.
      </p>
    );
  }

  const xMin = points[0].x;
  const xMax = points[points.length - 1].x;
  const yMaxRaw = Math.max(...points.map((point) => point.y), highlight?.y ?? 0);
  const yMax = yMaxRaw <= 0 ? 1 : yMaxRaw * 1.1;

  const plotWidth = WIDTH - PAD.left - PAD.right;
  const plotHeight = HEIGHT - PAD.top - PAD.bottom;

  const scaleX = (x: number) => PAD.left + ((x - xMin) / (xMax - xMin || 1)) * plotWidth;
  const scaleY = (y: number) => PAD.top + plotHeight - (y / yMax) * plotHeight;

  const linePath = points
    .map((point, index) => `${index === 0 ? "M" : "L"} ${scaleX(point.x).toFixed(2)} ${scaleY(point.y).toFixed(2)}`)
    .join(" ");
  const areaPath = `${linePath} L ${scaleX(xMax).toFixed(2)} ${(PAD.top + plotHeight).toFixed(2)} L ${scaleX(xMin).toFixed(2)} ${(PAD.top + plotHeight).toFixed(2)} Z`;

  const xTicks = ticks(xMin, xMax, 4);
  const yTicks = ticks(0, yMax, 4);

  const highlightPoint = highlight
    ? { x: scaleX(highlight.x), y: scaleY(highlight.y), rawX: highlight.x, rawY: highlight.y }
    : null;
  const inspected = hoverIdx !== null ? points[hoverIdx] : null;
  const activeMarkers =
    markers?.filter((marker) => Number.isFinite(marker.x) && Number.isFinite(marker.y)) ?? [];

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    const rect = event.currentTarget.getBoundingClientRect();
    if (!rect.width) return;
    const svgX = ((event.clientX - rect.left) / rect.width) * WIDTH;
    const ratio = (svgX - PAD.left) / plotWidth;
    if (ratio < -0.02 || ratio > 1.02) {
      setHoverIdx(null);
      return;
    }
    const targetX = xMin + Math.max(0, Math.min(1, ratio)) * (xMax - xMin);
    let bestIdx = 0;
    let bestDist = Infinity;
    for (let i = 0; i < points.length; i++) {
      const dist = Math.abs(points[i].x - targetX);
      if (dist < bestDist) {
        bestDist = dist;
        bestIdx = i;
      }
    }
    setHoverIdx(bestIdx);
  };

  return (
    <figure className={cn("w-full space-y-2.5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2 text-[0.6875rem] text-ink-faint">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <span className={cn("h-0.5 w-3.5 rounded-full bg-current", TONE_TEXT[tone])} />
            Model curve
          </span>
          {highlight ? (
            <span className="inline-flex items-center gap-1.5">
              <span className={cn("size-2 rounded-full bg-current", TONE_TEXT[tone])} />
              Current ({formatX(highlight.x)} {unitX ?? ""} → {formatY(highlight.y)} {unitY ?? ""})
            </span>
          ) : null}
          {activeMarkers.length > 0 ? (
            <span className="inline-flex items-center gap-1.5">
              <span className="size-2 rounded-full bg-gold" />
              Recorded runs ({activeMarkers.length})
            </span>
          ) : null}
        </div>
        {inspected ? (
          <span className="numeric rounded-md border border-line bg-panel-soft px-2 py-0.5 text-ink">
            {formatX(inspected.x)} {unitX ?? ""} · {formatY(inspected.y)} {unitY ?? ""}
          </span>
        ) : (
          <span className="text-[0.625rem] text-ink-faint">Hover curve to inspect values</span>
        )}
      </div>

      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        role="img"
        aria-label={ariaLabel}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoverIdx(null)}
        className={cn("aspect-[640/300] h-auto w-full touch-pan-y select-none", TONE_TEXT[tone])}
        style={height ? { maxHeight: height } : undefined}
      >
        <title>{ariaLabel}</title>
        {yTicks.map((tick) => (
          <g key={`y-${tick}`}>
            <line
              x1={PAD.left}
              x2={WIDTH - PAD.right}
              y1={scaleY(tick)}
              y2={scaleY(tick)}
              stroke="var(--line)"
              strokeDasharray="3 4"
              strokeWidth={1}
            />
            <text
              x={PAD.left - 10}
              y={scaleY(tick) + 4}
              textAnchor="end"
              fontSize={11}
              fill="var(--ink-faint)"
              className="numeric"
            >
              {formatY(tick)}
            </text>
          </g>
        ))}

        {xTicks.map((tick) => (
          <text
            key={`x-${tick}`}
            x={scaleX(tick)}
            y={HEIGHT - PAD.bottom + 20}
            textAnchor="middle"
            fontSize={11}
            fill="var(--ink-faint)"
            className="numeric"
          >
            {formatX(tick)}
          </text>
        ))}

        <path d={areaPath} fill="currentColor" opacity={0.08} />
        <path
          d={linePath}
          fill="none"
          stroke="currentColor"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {activeMarkers.map((marker, idx) => (
          <circle
            key={`marker-${idx}`}
            cx={scaleX(marker.x)}
            cy={scaleY(marker.y)}
            r={4.5}
            fill="var(--gold)"
            stroke="var(--panel)"
            strokeWidth={1.5}
          />
        ))}

        {highlightPoint ? (
          <g>
            <line
              x1={highlightPoint.x}
              x2={highlightPoint.x}
              y1={PAD.top}
              y2={PAD.top + plotHeight}
              stroke="var(--ink-faint)"
              strokeWidth={1}
              strokeDasharray="3 4"
            />
            <circle cx={highlightPoint.x} cy={highlightPoint.y} r={6.5} fill="currentColor" opacity={0.22} />
            <circle
              cx={highlightPoint.x}
              cy={highlightPoint.y}
              r={3.75}
              fill="currentColor"
              stroke="var(--panel)"
              strokeWidth={1.5}
            />
          </g>
        ) : null}

        {inspected ? (
          <g>
            <line
              x1={scaleX(inspected.x)}
              x2={scaleX(inspected.x)}
              y1={PAD.top}
              y2={PAD.top + plotHeight}
              stroke="var(--ink-soft)"
              strokeWidth={1}
            />
            <circle
              cx={scaleX(inspected.x)}
              cy={scaleY(inspected.y)}
              r={4}
              fill="var(--ink)"
              stroke="var(--panel)"
              strokeWidth={1.5}
            />
          </g>
        ) : null}

        <line
          x1={PAD.left}
          x2={WIDTH - PAD.right}
          y1={PAD.top + plotHeight}
          y2={PAD.top + plotHeight}
          stroke="var(--line-strong)"
          strokeWidth={1}
        />
        <line
          x1={PAD.left}
          x2={PAD.left}
          y1={PAD.top}
          y2={PAD.top + plotHeight}
          stroke="var(--line-strong)"
          strokeWidth={1}
        />

        <text
          x={PAD.left + plotWidth / 2}
          y={HEIGHT - 8}
          textAnchor="middle"
          fontSize={11.5}
          fill="var(--ink-soft)"
        >
          {xLabel}
          {unitX ? ` (${unitX})` : ""}
        </text>
        <text
          x={16}
          y={PAD.top + plotHeight / 2}
          textAnchor="middle"
          fontSize={11.5}
          fill="var(--ink-soft)"
          transform={`rotate(-90 16 ${PAD.top + plotHeight / 2})`}
        >
          {yLabel}
          {unitY ? ` (${unitY})` : ""}
        </text>
      </svg>
    </figure>
  );
}
