"use client";

import { useId, useState, type CSSProperties } from "react";
import { Minus, Plus } from "lucide-react";
import type { ParameterSpec } from "@/types/domain";
import { clamp, cn, formatValue } from "@/lib/utils";

export interface SliderFieldProps {
  spec: ParameterSpec;
  value: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
}

function roundToSpec(val: number, decimals: number): number {
  const factor = 10 ** decimals;
  return Math.round(val * factor) / factor;
}

export function SliderField({ spec, value, onChange, disabled = false, className }: SliderFieldProps) {
  const id = useId();
  const [focused, setFocused] = useState(false);
  const [draft, setDraft] = useState("");

  const decimals = spec.decimals ?? 0;
  const cleanMin = roundToSpec(spec.min, decimals);
  const cleanMax = roundToSpec(spec.max, decimals);
  const cleanStep = roundToSpec(spec.step, decimals);
  const cleanValue = roundToSpec(clamp(value, cleanMin, cleanMax), decimals);

  const rangeSpan = cleanMax - cleanMin || 1;
  const fill = clamp(((cleanValue - cleanMin) / rangeSpan) * 100, 0, 100);
  const describedBy = `${id}-help`;
  const display = focused ? draft : formatValue(cleanValue, decimals);

  const commit = (raw: string) => {
    const parsed = Number(raw);
    if (Number.isFinite(parsed)) {
      onChange(roundToSpec(clamp(parsed, cleanMin, cleanMax), decimals));
    }
    setFocused(false);
  };

  const stepBy = (direction: -1 | 1) => {
    const next = roundToSpec(clamp(cleanValue + direction * cleanStep, cleanMin, cleanMax), decimals);
    onChange(next);
  };

  return (
    <div className={cn("space-y-2 rounded-xl border border-line bg-panel-soft/60 p-3.5", className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label htmlFor={`${id}-range`} className="min-w-0 text-sm font-medium text-ink">
          <span>{spec.label}</span>
          <span className="ml-2 numeric text-xs font-normal text-ink-faint">
            ({spec.symbol})
          </span>
        </label>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={disabled || cleanValue <= cleanMin}
            onClick={() => stepBy(-1)}
            aria-label={`Decrease ${spec.label} by ${cleanStep} ${spec.unit}`}
            className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-panel text-ink-soft transition-colors hover:border-line-strong hover:text-ink disabled:pointer-events-none disabled:opacity-40"
          >
            <Minus className="size-3.5" aria-hidden="true" />
          </button>

          <div className="flex items-center rounded-md border border-line bg-panel px-2 focus-within:border-primary">
            <input
              id={`${id}-number`}
              name={`${spec.id}-number`}
              type="number"
              aria-label={`${spec.label} numeric input`}
              value={display}
              min={cleanMin}
              max={cleanMax}
              step={cleanStep}
              disabled={disabled}
              onFocus={(event) => {
                setDraft(String(cleanValue));
                setFocused(true);
                event.currentTarget.select();
              }}
              onChange={(event) => setDraft(event.target.value)}
              onBlur={(event) => commit(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  commit((event.target as HTMLInputElement).value);
                  event.currentTarget.blur();
                } else if (event.key === "Escape") {
                  setFocused(false);
                  event.currentTarget.blur();
                }
              }}
              className="numeric h-8 w-[4.5rem] bg-transparent text-right text-sm font-medium text-ink focus:outline-none disabled:opacity-50"
            />
            {spec.unit ? (
              <span className="ml-1.5 shrink-0 whitespace-nowrap text-xs text-ink-faint">{spec.unit}</span>
            ) : null}
          </div>

          <button
            type="button"
            disabled={disabled || cleanValue >= cleanMax}
            onClick={() => stepBy(1)}
            aria-label={`Increase ${spec.label} by ${cleanStep} ${spec.unit}`}
            className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-panel text-ink-soft transition-colors hover:border-line-strong hover:text-ink disabled:pointer-events-none disabled:opacity-40"
          >
            <Plus className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <input
        id={`${id}-range`}
        name={spec.id}
        type="range"
        min={cleanMin}
        max={cleanMax}
        step={cleanStep}
        value={cleanValue}
        disabled={disabled}
        aria-describedby={describedBy}
        aria-valuetext={`${formatValue(cleanValue, decimals)} ${spec.unit}`.trim()}
        onChange={(event) => onChange(roundToSpec(Number(event.target.value), decimals))}
        style={{ "--fill": `${fill}%` } as CSSProperties}
        className={cn(disabled && "cursor-not-allowed opacity-50")}
      />

      <div className="flex items-center justify-between text-[0.6875rem] text-ink-faint">
        <span className="numeric">
          {formatValue(cleanMin, decimals)} {spec.unit}
        </span>
        <span className="numeric">
          {formatValue(cleanMax, decimals)} {spec.unit}
        </span>
      </div>
      <p id={describedBy} className="text-xs leading-relaxed text-ink-faint">
        {spec.help}
      </p>
    </div>
  );
}
