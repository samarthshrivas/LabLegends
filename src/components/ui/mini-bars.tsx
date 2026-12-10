import { cn } from "@/lib/utils";

export interface MiniBarDatum {
  label: string;
  value: number;
  muted?: boolean;
}

export function MiniBars({
  data,
  tone = "primary",
  label,
  unit = "min",
  className,
}: {
  data: MiniBarDatum[];
  tone?: "primary" | "accent" | "gold";
  label: string;
  unit?: string;
  className?: string;
}) {
  const max = Math.max(1, ...data.map((datum) => datum.value));
  const toneClass = tone === "primary" ? "bg-primary" : tone === "accent" ? "bg-accent" : "bg-gold";

  return (
    <div className={className}>
      <div className="grid grid-cols-7 gap-2" role="img" aria-label={label}>
        {data.map((datum) => {
          const pct = datum.value > 0 ? Math.max(12, Math.round((datum.value / max) * 100)) : 6;
          return (
            <div key={datum.label} className="flex flex-col items-center gap-1.5">
              <span className="numeric text-[0.6875rem] leading-none text-ink-soft">
                {datum.value > 0 ? datum.value : "0"}
              </span>
              <div
                className="flex h-20 w-full items-end rounded-md bg-panel-strong/45 p-0.5"
                title={`${datum.label}: ${datum.value} ${unit}`}
              >
                <div
                  className={cn(
                    "w-full rounded-[4px] transition-[height] duration-500 ease-soft",
                    datum.value === 0 ? "min-h-[4px] bg-ink-faint/35" : toneClass,
                    datum.muted && "opacity-45",
                  )}
                  style={{ height: `${pct}%` }}
                />
              </div>
              <span className="text-[0.625rem] font-medium uppercase tracking-wider text-ink-faint">
                {datum.label}
              </span>
            </div>
          );
        })}
      </div>
      <p className="sr-only">
        {label} measured in {unit}.
      </p>
    </div>
  );
}
