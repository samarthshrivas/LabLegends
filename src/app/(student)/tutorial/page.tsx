"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChartLine,
  ChevronDown,
  CircleCheck,
  Eye,
  FlaskConical,
  Lightbulb,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button, buttonStyles } from "@/components/ui/button";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SliderField } from "@/components/ui/slider-field";
import { calculateCurrent } from "@/domain/experiments/physics/ohms-law";
import { usePrefersReducedMotion } from "@/lib/use-prefers-reduced-motion";
import { formatValue } from "@/lib/utils";
import type { ParameterSpec } from "@/types/domain";

const LOOP = ["Observe", "Question", "Hypothesize", "Experiment", "Analyze", "Reward", "Observe"];

const STEPS = [
  {
    title: "Pick a mystery",
    phase: "Discover",
    body: "Open the mission catalogue and choose a story that interests you. You do not need to be an expert — the mission teaches you what you need.",
    action: "Go to missions",
    href: "/missions",
  },
  {
    title: "Read the briefing",
    phase: "Observe",
    body: "The briefing gives you the story, the objective, and the model's limits. Look for the question you are trying to answer.",
  },
  {
    title: "Write a prediction first",
    phase: "Hypothesize",
    body: "Before you run anything, say what you expect and why. A good prediction names the variable you will change and the direction of the outcome.",
  },
  {
    title: "Change one thing at a time",
    phase: "Fair test",
    body: "Use the sliders to set up a run. Change one variable, press Run experiment, then compare it with a previous run.",
  },
  {
    title: "Explain with evidence",
    phase: "Analyze",
    body: "In your conclusion, quote at least one number from your observations and say whether your prediction was supported.",
  },
  {
    title: "Read feedback and retry",
    phase: "Improve",
    body: "Feedback is rule-based and immediate. It shows strengths and next steps. Retries are always allowed and never cost XP.",
    action: "See your progress",
    href: "/progress",
  },
];

const REASONING_HABITS = [
  {
    icon: Eye,
    text: "A prediction that names a variable and a clear direction.",
  },
  {
    icon: Lightbulb,
    text: "A scientific relationship explaining why that outcome occurs.",
  },
  {
    icon: SlidersHorizontal,
    text: "Two controlled runs that change only one variable at a time.",
  },
  {
    icon: ChartLine,
    text: "A conclusion that quotes exact recorded run values.",
  },
];

const RESISTANCE_SPEC: ParameterSpec = {
  id: "resistance",
  label: "Resistance",
  symbol: "R",
  unit: "Ω",
  min: 1,
  max: 100,
  step: 1,
  defaultValue: 20,
  decimals: 0,
  help: "Drag the slider, then predict what will happen to the current.",
};

type Prediction = "increase" | "decrease" | "same" | null;

export default function TutorialPage() {
  const reduced = usePrefersReducedMotion();
  const [resistance, setResistance] = useState(20);
  const [prediction, setPrediction] = useState<Prediction>(null);
  const [revealed, setRevealed] = useState(false);
  const [hintShown, setHintShown] = useState(false);

  const current = calculateCurrent(12, resistance);
  const correct = prediction === "decrease";
  const bulbGlow = revealed ? Math.min(1, current / 1.5) : 0.08;

  const run = () => {
    if (prediction === null) return;
    if (correct) {
      setRevealed(true);
    } else {
      setHintShown(true);
    }
  };

  const reset = () => {
    setResistance(20);
    setPrediction(null);
    setRevealed(false);
    setHintShown(false);
  };

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="First-timer guide"
        title="How to use LabLegends"
        description="A three-minute tour of the investigation loop, followed by a quick practice instrument."
        actions={
          <Link href="/missions" className={buttonStyles("primary", "md")}>
            Skip to missions
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        }
      />

      {/* Sleek horizontal sequence bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-3">
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium">
          {LOOP.map((label, index) => (
            <span key={`${label}-${index}`} className="inline-flex items-center gap-1.5">
              <span
                className={
                  index === 0 || index === LOOP.length - 1
                    ? "rounded-md border border-primary/30 bg-primary-soft px-2 py-0.5 text-primary"
                    : "rounded-md border border-line bg-panel-soft px-2 py-0.5 text-ink-soft"
                }
              >
                {label}
              </span>
              {index < LOOP.length - 1 ? <ArrowRight className="size-3 text-ink-faint" aria-hidden="true" /> : null}
            </span>
          ))}
        </div>
        <span className="text-xs text-ink-faint">Every mission follows this cycle.</span>
      </div>

      {/* Balanced 6-step grid */}
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {STEPS.map((step, index) => (
          <Panel key={step.title} className="flex flex-col justify-between gap-4 p-5">
            <div>
              <div className="flex items-center justify-between gap-2">
                <span className="numeric grid size-7 place-items-center rounded-md border border-primary/25 bg-primary-soft text-xs font-semibold text-primary">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <span className="text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                  {step.phase}
                </span>
              </div>
              <h2 className="mt-3.5 text-base font-semibold text-ink">{step.title}</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{step.body}</p>
            </div>

            <div className="border-t border-line pt-3 text-xs">
              {step.action && step.href ? (
                <Link
                  href={step.href}
                  className="inline-flex items-center gap-1.5 font-medium text-primary hover:underline"
                >
                  {step.action}
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              ) : (
                <span className="text-ink-faint">Step {index + 1} of 6 in the lab flow</span>
              )}
            </div>
          </Panel>
        ))}
      </section>

      {/* Interactive Practice Instrument */}
      <Panel className="p-5 sm:p-7">
        <PanelHeader
          eyebrow="Try it now"
          title="A 30-second practice run"
          description="Supply is locked at 12 V. Adjust resistance, commit to a prediction, then run the circuit model."
        />

        <div className="mt-6 grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-start">
          <div className="space-y-5">
            <SliderField
              spec={RESISTANCE_SPEC}
              value={resistance}
              onChange={(value) => {
                setResistance(value);
                setRevealed(false);
                setHintShown(false);
              }}
            />

            <fieldset className="space-y-2">
              <legend className="text-sm font-medium text-ink">
                If resistance increases, what happens to current?
              </legend>
              <div className="flex flex-wrap gap-2">
                {[
                  { id: "increase", label: "It increases" },
                  { id: "decrease", label: "It decreases" },
                  { id: "same", label: "It stays the same" },
                ].map((option) => (
                  <button
                    key={option.id}
                    type="button"
                    aria-pressed={prediction === option.id}
                    onClick={() => {
                      setPrediction(option.id as Prediction);
                      setRevealed(false);
                      setHintShown(false);
                    }}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                      prediction === option.id
                        ? "border-primary/45 bg-primary-soft text-primary"
                        : "border-line bg-panel-soft text-ink-soft hover:border-line-strong hover:text-ink"
                    }`}
                  >
                    {option.label}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="flex flex-wrap items-center gap-3">
              <Button onClick={run} disabled={prediction === null}>
                <Play className="size-4" aria-hidden="true" />
                Run model
              </Button>
              <Button variant="ghost" size="sm" onClick={reset}>
                <RotateCcw className="size-3.5" aria-hidden="true" />
                Reset
              </Button>
            </div>
          </div>

          <div className="space-y-3" aria-live="polite">
            {/* Clean mini circuit instrument preview (output masked until unlocked) */}
            <div className="overflow-hidden rounded-xl border border-line bg-[var(--stage-surface)] p-3">
              <svg
                viewBox="0 0 360 120"
                role="img"
                aria-label={`Practice circuit schematic set to 12 volts and ${resistance} ohms. ${revealed ? `Measured current ${formatValue(current, 3)} amps.` : "Run model after predicting to reveal current."}`}
                className="block h-auto w-full"
              >
                <g stroke="var(--stage-grid)" strokeWidth="1">
                  <line x1="0" y1="60" x2="360" y2="60" />
                  <line x1="90" y1="0" x2="90" y2="120" />
                  <line x1="180" y1="0" x2="180" y2="120" />
                  <line x1="270" y1="0" x2="270" y2="120" />
                </g>

                <path
                  d="M 56 88 L 56 30 L 96 30 M 112 30 L 304 30 L 304 88 L 56 88"
                  fill="none"
                  stroke="var(--primary)"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />

                {/* 12 V cell */}
                <line x1="96" y1="18" x2="96" y2="42" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
                <line x1="112" y1="23" x2="112" y2="37" stroke="var(--primary)" strokeWidth="2.25" strokeLinecap="round" />
                <text x="104" y="56" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="var(--primary)" className="numeric">
                  12 V
                </text>

                {/* Resistor box */}
                <rect x="158" y="16" width="84" height="28" rx="6" fill="var(--panel)" stroke="var(--accent)" strokeWidth="1.5" />
                <text x="200" y="34" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="var(--accent)" className="numeric">
                  R = {resistance} Ω
                </text>

                {/* Filament indicator & masked/unlocked ammeter */}
                <circle
                  cx="132"
                  cy="88"
                  r="13"
                  fill="var(--gold)"
                  fillOpacity={bulbGlow * 0.45}
                  className={reduced ? "" : "transition-all duration-300"}
                />
                <circle cx="132" cy="88" r="7.5" fill="var(--panel)" stroke="var(--gold)" strokeWidth="1.5" />
                <circle cx="132" cy="88" r="3" fill="var(--gold)" fillOpacity={0.25 + bulbGlow * 0.75} />

                <rect x="196" y="72" width="86" height="32" rx="6" fill="var(--panel)" stroke="var(--line-strong)" />
                <text x="239" y="92" textAnchor="middle" fontSize="11" fontWeight="700" fill={revealed ? "var(--positive)" : "var(--ink-faint)"} className="numeric">
                  {revealed ? `${formatValue(current, 3)} A` : "?.??? A"}
                </text>
              </svg>
            </div>

            {prediction === null ? (
              <p className="rounded-xl border border-dashed border-line px-4 py-5 text-center text-xs text-ink-faint">
                Select a prediction on the left, then click <span className="font-medium text-ink">Run model</span> to
                unlock the ammeter reading.
              </p>
            ) : null}

            {hintShown && !revealed ? (
              <div className="rounded-xl border border-gold/30 bg-gold-soft/40 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-gold">
                  <Lightbulb className="size-3.5" aria-hidden="true" />
                  A hint first
                </p>
                <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                  Look at the relationship I = V ÷ R. Voltage stays fixed at 12 V, so only the denominator increases.
                  What happens to a fraction when its denominator gets larger?
                </p>
                <Button variant="outline" size="sm" className="mt-3" onClick={() => setRevealed(true)}>
                  Show the result
                </Button>
              </div>
            ) : null}

            {revealed ? (
              <div className="rounded-xl border border-positive/30 bg-positive-soft/40 p-4">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.1em] text-positive">
                  <CircleCheck className="size-3.5" aria-hidden="true" />
                  Model result
                </p>
                <p className="numeric mt-1.5 text-xl font-semibold text-ink">{formatValue(current, 3)} A</p>
                <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
                  At {resistance} Ω with 12 V, current = 12 ÷ {resistance} = {formatValue(current, 3)} A.
                  {correct
                    ? " Your prediction matched the model."
                    : " Increasing resistance reduces the current for the same voltage."}
                </p>
              </div>
            ) : null}
          </div>
        </div>
      </Panel>

      {/* Matched Bottom Cards */}
      <div className="grid gap-5 lg:grid-cols-2">
        <Panel className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <PanelHeader
              eyebrow="What counts"
              title="Good reasoning looks like this"
              description="The deterministic rubric checks these four scientific habits — never speed."
            />
            <ul className="mt-5 space-y-3.5">
              {REASONING_HABITS.map((item) => {
                const Icon = item.icon;
                return (
                  <li key={item.text} className="flex items-start gap-3 text-sm leading-relaxed text-ink-soft">
                    <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-md border border-primary/25 bg-primary-soft text-primary">
                      <Icon className="size-3.5" aria-hidden="true" />
                    </span>
                    <span>{item.text}</span>
                  </li>
                );
              })}
            </ul>
          </div>
          <p className="mt-5 border-t border-line pt-3 text-xs text-ink-faint">
            A testable hypothesis that turns out false can still earn high reasoning marks when backed by controlled runs.
          </p>
        </Panel>

        <Panel className="p-5 sm:p-6">
          <PanelHeader eyebrow="Good to know" title="Common questions" />
          <div className="mt-4 space-y-2.5">
            {[
              { q: "Do hints cost XP?", a: "No. Progressive hints are learning support and never subtract XP." },
              { q: "Can I retry a mission?", a: "Yes. Retries are always allowed and never reduce your XP." },
              { q: "Is this real equipment?", a: "No. Every experiment is a labelled virtual simulation model." },
              { q: "Where is my work saved?", a: "In this browser's local demo storage. Clearing site data resets it." },
            ].map((item) => (
              <details key={item.q} className="group rounded-xl border border-line bg-panel-soft px-3.5 py-3">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-sm font-medium text-ink">
                  <span>{item.q}</span>
                  <ChevronDown
                    className="size-4 shrink-0 text-ink-faint transition-transform duration-200 group-open:rotate-180"
                    aria-hidden="true"
                  />
                </summary>
                <p className="mt-2 text-xs leading-relaxed text-ink-soft">{item.a}</p>
              </details>
            ))}
          </div>
        </Panel>
      </div>

      <section className="panel flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary-soft text-primary">
            <FlaskConical className="size-4" aria-hidden="true" />
          </span>
          <div>
            <h2 className="text-base font-semibold text-ink">Ready for a real mission?</h2>
            <p className="mt-1 text-sm text-ink-soft">Twelve interactive investigations are ready in the catalogue.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/student" className={buttonStyles("outline", "md")}>
            Back to home
          </Link>
          <Link href="/missions" className={buttonStyles("primary", "md")}>
            <Sparkles className="size-4" aria-hidden="true" />
            Choose a mission
          </Link>
        </div>
      </section>

      <p className="flex items-center justify-center gap-2 text-xs text-ink-faint">
        <BookOpen className="size-3.5" aria-hidden="true" />
        You can revisit this guide any time from the sidebar.
      </p>
    </div>
  );
}
