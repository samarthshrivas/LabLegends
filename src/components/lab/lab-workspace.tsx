"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  CircleCheck,
  FlaskConical,
  HelpCircle,
  History,
  ListChecks,
  Play,
  RotateCcw,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { ExperimentStage } from "@/components/lab/experiment-stage";
import { HintPanel } from "@/components/lab/hint-panel";
import { HypothesisPanel } from "@/components/lab/hypothesis-panel";
import {
  LAB_TOUR_STEPS,
  LabTour,
  setLabTourDismissed,
  useLabTourDismissed,
} from "@/components/lab/lab-tour";
import { ModelChart } from "@/components/lab/model-chart";
import { ObservationPanel } from "@/components/lab/observation-panel";
import { RenderCapabilityChip } from "@/components/lab/render-capability-chip";
import { RunHistory } from "@/components/lab/run-history";
import { Button, buttonStyles } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { SliderField } from "@/components/ui/slider-field";
import { TextAreaField } from "@/components/ui/field";
import { requireExperimentModel } from "@/domain/experiments";
import { OHMS_LAW_MODEL_ID } from "@/domain/experiments/physics/ohms-law";
import { NEWTONS_SECOND_LAW_MODEL_ID } from "@/domain/experiments/physics/newtons-second-law";
import { PROJECTILE_MOTION_MODEL_ID } from "@/domain/experiments/physics/projectile-motion";
import { REFLECTION_MODEL_ID } from "@/domain/experiments/physics/reflection-of-light";
import { DILUTION_MODEL_ID } from "@/domain/experiments/chemistry/dilution";
import { TITRATION_MODEL_ID } from "@/domain/experiments/chemistry/acid-base-titration";
import { REACTION_RATE_MODEL_ID } from "@/domain/experiments/chemistry/reaction-rate";
import { ELECTROLYSIS_MODEL_ID } from "@/domain/experiments/chemistry/electrolysis";
import { PHOTOSYNTHESIS_MODEL_ID } from "@/domain/experiments/biology/photosynthesis";
import { OSMOSIS_MODEL_ID } from "@/domain/experiments/biology/osmosis";
import { HEART_CIRCULATION_MODEL_ID } from "@/domain/experiments/biology/heart-circulation";
import { GENETICS_MODEL_ID } from "@/domain/experiments/biology/mendelian-genetics";
import { evaluateAttempt } from "@/domain/evaluation/rubric";
import { calculateXp, evaluateBadges } from "@/domain/rewards/rewards";
import { useDemoStore } from "@/lib/demo-store";
import { cn, createId } from "@/lib/utils";
import type { Attempt, ExperimentRun, Mission } from "@/types/domain";

function defaultParameters(mission: Mission): Record<string, number> {
  return Object.fromEntries(mission.parameters.map((spec) => [spec.id, spec.defaultValue]));
}

const OUTPUT_META: Record<string, { key: string; label: string; unit: string; parameters: string[] }> = {
  [OHMS_LAW_MODEL_ID]: {
    key: "current",
    label: "Current",
    unit: "A",
    parameters: ["voltage", "resistance"],
  },
  [NEWTONS_SECOND_LAW_MODEL_ID]: {
    key: "acceleration",
    label: "Acceleration",
    unit: "m/s²",
    parameters: ["appliedForce", "mass", "simSpeed"],
  },
  [PROJECTILE_MOTION_MODEL_ID]: {
    key: "range",
    label: "Range",
    unit: "m",
    parameters: ["initialVelocity", "launchAngle", "gravity"],
  },
  [REFLECTION_MODEL_ID]: {
    key: "reflectionAngle",
    label: "Reflection θᵣ",
    unit: "°",
    parameters: ["incidenceAngle", "wavelength"],
  },
  [DILUTION_MODEL_ID]: {
    key: "finalConcentration",
    label: "Final conc.",
    unit: "mol/L",
    parameters: ["initialConcentration", "initialVolume", "finalVolume"],
  },
  [TITRATION_MODEL_ID]: {
    key: "ph",
    label: "Solution pH",
    unit: "pH",
    parameters: ["acidConcentration", "baseConcentration", "titrantVolume"],
  },
  [REACTION_RATE_MODEL_ID]: {
    key: "productFormed",
    label: "Product",
    unit: "mol/L",
    parameters: ["temperature", "concentration", "duration"],
  },
  [ELECTROLYSIS_MODEL_ID]: {
    key: "depositedMass",
    label: "Cu mass",
    unit: "g",
    parameters: ["voltage", "concentration", "duration"],
  },
  [PHOTOSYNTHESIS_MODEL_ID]: {
    key: "rate",
    label: "Relative rate",
    unit: "%",
    parameters: ["light", "co2"],
  },
  [OSMOSIS_MODEL_ID]: {
    key: "relativeProtoplastVolume",
    label: "Protoplast vol.",
    unit: "%",
    parameters: ["externalConcentration", "internalConcentration"],
  },
  [HEART_CIRCULATION_MODEL_ID]: {
    key: "cardiacOutput",
    label: "Cardiac output",
    unit: "L/min",
    parameters: ["heartRate", "simSpeed"],
  },
  [GENETICS_MODEL_ID]: {
    key: "dominantPhenotypePct",
    label: "Purple prob.",
    unit: "%",
    parameters: ["parent1Genotype", "parent2Genotype", "sampleSize", "trialNumber"],
  },
};

type AnalysisTab = "observations" | "chart" | "history";
type MobileSection = "notebook" | "stage" | "analysis";

export function LabWorkspace({ mission }: { mission: Mission }) {
  const router = useRouter();
  const { state, startAttempt, patchAttempt, addRun, revealHint, completeAttempt } = useDemoStore();
  const [parameterOverride, setParameterOverride] = useState<Record<string, number> | null>(null);
  const [selectedRunId, setSelectedRunId] = useState<string | null>(null);
  const [runError, setRunError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [analysisTab, setAnalysisTab] = useState<AnalysisTab>("observations");
  const [mobileSection, setMobileSection] = useState<MobileSection | null>(null);
  const tourDismissed = useLabTourDismissed();
  const [tourManualOpen, setTourManualOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);

  const tourOpen = tourManualOpen || !tourDismissed;

  const handleOpenTour = () => {
    setTourStep(0);
    setMobileSection(LAB_TOUR_STEPS[0].mobileSection);
    setTourManualOpen(true);
  };

  const handleSkipTour = () => {
    setTourManualOpen(false);
    setLabTourDismissed(true);
    setTourStep(0);
  };

  const handleTourStepChange = (nextIndex: number) => {
    const clamped = Math.max(0, Math.min(LAB_TOUR_STEPS.length - 1, nextIndex));
    setTourStep(clamped);
    setMobileSection(LAB_TOUR_STEPS[clamped].mobileSection);
  };

  const attempt = state.attempts.find(
    (item) => item.missionId === mission.id && item.status !== "completed",
  );
  const runs = attempt?.runs ?? [];
  const prediction = attempt?.prediction ?? "";
  const justification = attempt?.justification ?? "";
  const conclusion = attempt?.conclusion ?? "";
  const latestRun = runs[runs.length - 1];
  const parameters = parameterOverride ?? latestRun?.parameters ?? defaultParameters(mission);

  const model = useMemo(() => requireExperimentModel(mission.experimentModelId), [mission.experimentModelId]);
  const output = OUTPUT_META[mission.experimentModelId] ?? OUTPUT_META[OHMS_LAW_MODEL_ID];
  const selectedRun = runs.find((run) => run.id === selectedRunId) ?? latestRun;
  const explanation = selectedRun
    ? model.run({ parameters: selectedRun.parameters }).explanation
    : undefined;

  const hypothesisReady = prediction.trim().length >= 8 && justification.trim().length >= 8;
  const conclusionReady = conclusion.trim().length >= 10;
  const locked = runs.length > 0;
  const step = runs.length === 0 ? 0 : conclusionReady ? 2 : 1;

  const activeMobileSection: MobileSection =
    mobileSection ?? (!hypothesisReady && runs.length === 0 ? "notebook" : "stage");

  /** Creates the attempt on the first interaction, so no setState-in-effect is needed. */
  const ensureAttempt = (): Attempt => attempt ?? startAttempt(mission.id);

  const updateField = (field: "prediction" | "justification" | "conclusion", value: string) => {
    const current = ensureAttempt();
    patchAttempt(current.id, { [field]: value });
    if (field === "conclusion") setSubmitError(null);
  };

  const handleRun = () => {
    const current = ensureAttempt();
    const validation = model.validate({ parameters });
    if (!validation.isValid) {
      setRunError(validation.errors.join(" "));
      return;
    }
    const result = model.run({ parameters });
    const run: ExperimentRun = {
      id: createId("run"),
      runNumber: current.runs.length + 1,
      parameters: { ...parameters },
      observations: result.observations,
      warnings: result.warnings,
      createdAt: new Date().toISOString(),
    };
    addRun(current.id, run);
    setSelectedRunId(run.id);
    setParameterOverride(null);
    setRunError(null);
    setAnalysisTab("observations");
  };

  const handleSubmit = () => {
    const current = ensureAttempt();
    if (!conclusionReady) {
      setSubmitError("Write a conclusion of at least 10 characters before submitting.");
      return;
    }
    const submission = { prediction, justification, conclusion, runs: current.runs };
    const evaluation = evaluateAttempt(submission, {
      rubric: mission.rubric,
      masteryThreshold: mission.masteryThreshold,
      concepts: mission.concepts,
      subject: mission.subject,
    });
    const xp = calculateXp(mission.baseXp, evaluation, current).xp;
    const badges = evaluateBadges({ ...current, prediction, justification, conclusion }, evaluation);
    completeAttempt(current.id, evaluation, xp, badges);
    router.push(`/results/${current.id}`);
  };

  return (
    <div className="space-y-5">
      {/* Compact Mission Header + Single-Line Stepper */}
      <div className="flex flex-col gap-3 border-b border-line pb-4 xl:flex-row xl:items-end xl:justify-between">
        <div className="space-y-2">
          <Link
            href={`/missions/${mission.id}`}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-ink-faint transition-colors hover:text-primary"
          >
            <ArrowLeft className="size-3.5" aria-hidden="true" />
            Mission briefing
          </Link>
          <div className="flex flex-wrap items-center gap-1.5">
            <Chip tone={mission.subject}>{mission.subject}</Chip>
            <Chip tone="neutral">{mission.codename}</Chip>
            <Chip tone="positive">
              <ShieldCheck className="size-3" aria-hidden="true" />
              Simulated
            </Chip>
            <RenderCapabilityChip />
          </div>
          <h1 className="text-xl font-semibold tracking-tight text-ink sm:text-2xl">{mission.title}</h1>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <ol className="flex items-center gap-1.5 overflow-x-auto pb-0.5" aria-label="Investigation progress">
            {["Hypothesis", "Experiment", "Conclusion"].map((label, index) => (
              <li key={label} className="flex shrink-0 items-center gap-1.5">
                <span
                  className={cn(
                    "numeric inline-flex items-center gap-1 whitespace-nowrap rounded-md border px-2.5 py-1 text-[0.6875rem] font-medium",
                    index === step
                      ? "border-primary/45 bg-primary-soft text-primary"
                      : index < step
                        ? "border-positive/35 bg-positive-soft text-positive"
                        : "border-line bg-panel-soft text-ink-faint",
                  )}
                  aria-current={index === step ? "step" : undefined}
                >
                  {index < step ? <CircleCheck className="size-3" aria-hidden="true" /> : null}
                  {index + 1}. {label}
                </span>
                {index < 2 ? <span className="h-px w-2.5 bg-line" aria-hidden="true" /> : null}
              </li>
            ))}
          </ol>

          <button
            type="button"
            onClick={handleOpenTour}
            className={buttonStyles("outline", "sm", "whitespace-nowrap")}
          >
            <HelpCircle className="size-3.5 text-primary" aria-hidden="true" />
            Feature tour
          </button>
        </div>
      </div>

      {/* Mobile Segmented Switcher (keeps Step 1 Hypothesis immediately reachable at 390px) */}
      <div
        className="grid grid-cols-3 gap-1 rounded-lg border border-line bg-panel-soft p-1 lg:hidden"
        role="tablist"
        aria-label="Lab workspace sections"
      >
        {[
          { id: "notebook" as const, label: "Notebook" },
          { id: "stage" as const, label: "Apparatus" },
          { id: "analysis" as const, label: `Data (${runs.length})` },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeMobileSection === tab.id}
            onClick={() => setMobileSection(tab.id)}
            className={cn(
              "rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
              activeMobileSection === tab.id
                ? "bg-panel text-ink shadow-sm ring-1 ring-inset ring-line-strong"
                : "text-ink-faint hover:text-ink-soft",
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Split Workbench Grid */}
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1.52fr)_minmax(340px,1fr)]">
        {/* Left Primary Column: Stage + Controls + Tabbed Analysis Deck */}
        <div className="min-w-0 space-y-5">
          <div className={cn("space-y-4", activeMobileSection !== "stage" && "hidden lg:block")}>
            <div data-tour="stage">
              <Panel className="overflow-hidden p-4 sm:p-5">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <PanelHeader
                    eyebrow="Virtual apparatus"
                    title="Experiment stage"
                    description="Adjust controls directly or below, then run the deterministic model."
                  />
                  <Chip tone="neutral">v{model.version}</Chip>
                </div>
                <ExperimentStage
                  subject={mission.subject}
                  modelId={mission.experimentModelId}
                  parameters={parameters}
                  observations={selectedRun?.observations ?? []}
                  specs={mission.parameters}
                  runs={runs}
                  onParameterChange={(id, value) =>
                    setParameterOverride((current) => ({ ...(current ?? parameters), [id]: value }))
                  }
                />
              </Panel>
            </div>

            <div data-tour="controls">
              <Panel className="p-4 sm:p-5">
              <PanelHeader
                eyebrow="Step 2 · Controls"
                title="Set up your run"
                description="Change one variable at a time while holding others constant for a fair test."
              />
              <div className="mt-4 grid gap-3.5 sm:grid-cols-2">
                {mission.parameters.map((spec) => (
                  <SliderField
                    key={spec.id}
                    spec={spec}
                    value={parameters[spec.id] ?? spec.defaultValue}
                    onChange={(value) =>
                      setParameterOverride((current) => ({ ...(current ?? parameters), [spec.id]: value }))
                    }
                  />
                ))}
              </div>

              {runError ? (
                <p role="alert" className="mt-3 rounded-lg border border-negative/30 bg-negative-soft p-3 text-xs text-negative">
                  {runError}
                </p>
              ) : null}

              <div className="mt-4 flex flex-wrap items-center gap-2.5 border-t border-line pt-4">
                <Button onClick={handleRun} disabled={!hypothesisReady} size="md">
                  <Play className="size-4" aria-hidden="true" />
                  Run experiment
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setParameterOverride(defaultParameters(mission));
                    setRunError(null);
                  }}
                >
                  <RotateCcw className="size-3.5" aria-hidden="true" />
                  Reset controls
                </Button>
                {!hypothesisReady ? (
                  <button
                    type="button"
                    onClick={() => setMobileSection("notebook")}
                    className="text-xs text-ink-faint underline-offset-2 hover:text-primary hover:underline lg:cursor-default lg:no-underline lg:hover:text-ink-faint"
                  >
                    Complete your hypothesis first.
                  </button>
                ) : (
                  <span className="text-xs text-positive">Hypothesis ready — run the model.</span>
                )}
              </div>
              </Panel>
            </div>
          </div>

          {/* Tabbed Analysis Deck (Observations | Model Curve | Run Log) */}
          <div data-tour="analysis" className={cn(activeMobileSection !== "analysis" && "hidden lg:block")}>
            <Panel className="p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-3.5">
                <div>
                  <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-ink-faint">
                    Evidence & Analysis
                  </p>
                  <h2 className="mt-0.5 text-base font-semibold text-ink">
                    {analysisTab === "observations"
                      ? selectedRun
                        ? `Run #${selectedRun.runNumber} readings`
                        : "Observations"
                      : analysisTab === "chart"
                        ? "Model response curve"
                        : `Experiment run log (${runs.length})`}
                  </h2>
                </div>

                <div
                  className="inline-flex rounded-lg border border-line bg-panel-soft p-0.5"
                  role="tablist"
                  aria-label="Analysis views"
                >
                  {[
                    { id: "observations" as const, label: "Readings", icon: ListChecks },
                    { id: "chart" as const, label: "Curve", icon: BarChart3 },
                    { id: "history" as const, label: `Log (${runs.length})`, icon: History },
                  ].map((tab) => {
                    const Icon = tab.icon;
                    const active = analysisTab === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setAnalysisTab(tab.id)}
                        className={cn(
                          "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                          active
                            ? "bg-panel text-ink ring-1 ring-inset ring-line-strong"
                            : "text-ink-faint hover:text-ink-soft",
                        )}
                      >
                        <Icon className="size-3.5" aria-hidden="true" />
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-4">
                {analysisTab === "observations" ? (
                  <ObservationPanel
                    observations={selectedRun?.observations ?? []}
                    warnings={selectedRun?.warnings ?? []}
                    explanation={explanation}
                  />
                ) : null}

                {analysisTab === "chart" ? (
                  <ModelChart
                    subject={mission.subject}
                    modelId={mission.experimentModelId}
                    parameters={parameters}
                    runs={runs}
                  />
                ) : null}

                {analysisTab === "history" ? (
                  <RunHistory
                    runs={runs}
                    selectedRunId={selectedRun?.id ?? null}
                    onSelect={(id) => {
                      setSelectedRunId(id);
                      setAnalysisTab("observations");
                    }}
                    parameterKeys={output.parameters}
                    outputKey={output.key}
                    outputLabel={output.label}
                    outputUnit={output.unit}
                  />
                ) : null}
              </div>
            </Panel>
          </div>
        </div>

        {/* Right Notebook Rail: Step 1 Hypothesis + Step 3 Conclusion + Hints + Model Note */}
        <div className={cn("min-w-0 space-y-4", activeMobileSection !== "notebook" && "hidden lg:block")}>
          <div data-tour="hypothesis">
            <HypothesisPanel
              mission={mission}
              prediction={prediction}
              justification={justification}
              onPredictionChange={(value) => updateField("prediction", value)}
              onJustificationChange={(value) => updateField("justification", value)}
              locked={locked}
            />
          </div>

          {hypothesisReady && runs.length === 0 ? (
            <div className="lg:hidden">
              <Button onClick={() => setMobileSection("stage")} className="w-full" size="md">
                Proceed to Apparatus & Controls
                <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            </div>
          ) : null}

          <div data-tour="conclusion">
            <Panel className="p-5 sm:p-6">
            <PanelHeader
              eyebrow="Step 3 · Conclusion"
              title="Make sense of the evidence"
              description={mission.conclusionPrompt}
            />
            <div className="mt-4">
              <TextAreaField
                label="My conclusion"
                value={conclusion}
                onChange={(value) => updateField("conclusion", value)}
                rows={4}
                maxLength={700}
                placeholder="The evidence shows … because … This supports / changes my prediction because …"
                hint="Cite at least one recorded value and say whether your prediction was supported."
                error={submitError ?? undefined}
              />
            </div>
            <div className="mt-4 border-t border-line pt-4">
              <Button onClick={handleSubmit} disabled={!conclusionReady || runs.length === 0} className="w-full">
                <Send className="size-4" aria-hidden="true" />
                Submit for feedback
              </Button>
              <p className="mt-2 text-center text-[0.6875rem] text-ink-faint">
                Feedback is rule-based and immediate. Retries are always allowed and never cost XP.
              </p>
            </div>
            </Panel>
          </div>

          <div data-tour="hints">
            <HintPanel
              hints={mission.hints}
              revealedIds={attempt?.revealedHintIds ?? []}
              onReveal={(hintId) => revealHint(ensureAttempt().id, hintId)}
            />
          </div>

          <div className="rounded-xl border border-line bg-panel-soft p-4">
            <p className="flex items-center gap-2 text-xs font-semibold text-ink">
              <FlaskConical className="size-3.5 text-primary" aria-hidden="true" />
              Model note
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-faint">{mission.limitations}</p>
            <Link href={`/missions/${mission.id}`} className={buttonStyles("ghost", "sm", "mt-2 -ml-3")}>
              <Sparkles className="size-3.5" aria-hidden="true" />
              Full assumptions & sources
            </Link>
          </div>
        </div>
      </div>

      <LabTour
        open={tourOpen}
        stepIndex={tourStep}
        onStepChange={handleTourStepChange}
        onSkip={handleSkipTour}
      />
    </div>
  );
}
