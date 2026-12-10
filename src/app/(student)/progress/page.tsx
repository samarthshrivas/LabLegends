"use client";

import Link from "next/link";
import {
  ArrowRight,
  CircleCheck,
  Eye,
  FlaskConical,
  Lock,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trophy,
} from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { buttonStyles } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { MiniBars } from "@/components/ui/mini-bars";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Progress } from "@/components/ui/progress";
import { ScoreRing } from "@/components/ui/score-ring";
import { EmptyState } from "@/components/ui/section";
import { DEMO_WEEKLY_ACTIVITY } from "@/data/demo";
import { MISSIONS, SUBJECT_META, getMission } from "@/data/missions";
import { BADGES, levelProgress } from "@/domain/rewards/rewards";
import { useDemoStore } from "@/lib/demo-store";
import { cn, formatValue } from "@/lib/utils";
import type { Subject } from "@/types/domain";

const BADGE_ICONS = {
  eye: Eye,
  sliders: SlidersHorizontal,
  search: Search,
  flask: FlaskConical,
  trophy: Trophy,
  spark: Sparkles,
} as const;

export default function ProgressPage() {
  const { state } = useDemoStore();
  const level = levelProgress(state.student.xp);
  const attempts = [...state.attempts].sort(
    (a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime(),
  );
  const scored = attempts.filter((attempt) => attempt.evaluation);
  const average =
    scored.length > 0
      ? scored.reduce((sum, attempt) => sum + (attempt.evaluation?.total ?? 0), 0) / scored.length
      : 0;

  const subjectAverages = (["physics", "chemistry", "biology"] as Subject[]).map((subject) => {
    const relevant = scored.filter((attempt) => getMission(attempt.missionId)?.subject === subject);
    return {
      subject,
      value:
        relevant.length > 0
          ? relevant.reduce((sum, attempt) => sum + (attempt.evaluation?.total ?? 0), 0) / relevant.length
          : 0,
      count: relevant.length,
    };
  });

  const earnedCount = BADGES.filter((badge) => state.student.badgeIds.includes(badge.id)).length;
  const weeklyMinutes = DEMO_WEEKLY_ACTIVITY.reduce((sum, day) => sum + day.minutes, 0);

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Learning record"
        title="Your progress"
        description="A transparent view of what you have practised, what you have mastered, and your reasoning streaks."
        actions={
          <Link href="/missions" className={buttonStyles("outline", "md")}>
            Browse missions
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        }
      />

      {/* Row 1: Unified Overview (no duplicate KPI tiles) + Learning Time */}
      <div className="grid gap-5 lg:grid-cols-[1.25fr_1fr]">
        <Panel className="flex flex-col justify-between gap-5 p-5 sm:p-6">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <ScoreRing
              value={average}
              label="Average score"
              caption={`${scored.length} scored attempt${scored.length === 1 ? "" : "s"}`}
              tone="primary"
              size={122}
              strokeWidth={8}
            />

            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                  Current rank
                </p>
                <div className="mt-0.5 flex items-baseline justify-between gap-2">
                  <h2 className="text-lg font-semibold text-ink">Level {level.level}</h2>
                  <span className="numeric text-xs text-ink-faint">
                    {(level.required - level.intoLevel).toLocaleString()} XP to Level {level.level + 1}
                  </span>
                </div>
              </div>

              <Progress
                value={level.intoLevel}
                max={level.required}
                label="Level progress"
                tone="gold"
                showValue
              />

              <p className="text-xs leading-relaxed text-ink-soft">
                Scores reward prediction, fair testing, and evidence citation — time taken and retries never penalize
                your score.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 divide-x divide-line border-t border-line pt-4">
            <div className="pr-3">
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-faint">Total XP</p>
              <p className="numeric mt-0.5 text-lg font-semibold text-gold">{state.student.xp.toLocaleString()}</p>
            </div>
            <div className="px-3">
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-faint">Mastered</p>
              <p className="numeric mt-0.5 text-lg font-semibold text-ink">
                {state.completedMissionIds.length}{" "}
                <span className="text-xs font-normal text-ink-faint">/ {MISSIONS.length}</span>
              </p>
            </div>
            <div className="pl-3">
              <p className="text-[0.625rem] font-semibold uppercase tracking-[0.12em] text-ink-faint">Badges</p>
              <p className="numeric mt-0.5 text-lg font-semibold text-primary">
                {earnedCount} <span className="text-xs font-normal text-ink-faint">/ {BADGES.length}</span>
              </p>
            </div>
          </div>
        </Panel>

        <Panel className="flex flex-col justify-between p-5 sm:p-6">
          <PanelHeader
            eyebrow="This week"
            title="Learning time"
            description="Minutes spent investigating in the demo record."
          />
          <div className="mt-4">
            <MiniBars
              data={DEMO_WEEKLY_ACTIVITY.map((day) => ({ label: day.day, value: day.minutes }))}
              label="Minutes spent learning this week"
              tone="primary"
            />
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-xs text-ink-faint">
            <span>Weekly logged focus</span>
            <span className="numeric font-semibold text-ink">{weeklyMinutes} min total</span>
          </div>
        </Panel>
      </div>

      {/* Row 2: Balanced Attempt History + Subject Reasoning Strength */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
        <Panel className="min-w-0 p-5 sm:p-6">
          <PanelHeader eyebrow="Attempt history" title="Every investigation, recorded" />
          {attempts.length > 0 ? (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full min-w-[500px] border-collapse text-left text-xs">
                <caption className="sr-only">Attempt history</caption>
                <thead>
                  <tr className="border-b border-line text-[0.625rem] uppercase tracking-[0.12em] text-ink-faint">
                    <th scope="col" className="py-2 pr-3 font-medium">
                      Mission
                    </th>
                    <th scope="col" className="px-2 py-2 font-medium">
                      Status
                    </th>
                    <th scope="col" className="px-2 py-2 font-medium">
                      Score
                    </th>
                    <th scope="col" className="px-2 py-2 font-medium">
                      XP
                    </th>
                    <th scope="col" className="px-2 py-2 font-medium">
                      Started
                    </th>
                    <th scope="col" className="py-2 pl-2 font-medium">
                      <span className="sr-only">Open</span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {attempts.map((attempt) => {
                    const mission = getMission(attempt.missionId);
                    return (
                      <tr key={attempt.id} className="border-b border-line/60 last:border-0">
                        <td className="py-3 pr-3">
                          <p className="font-medium text-ink">{mission?.title ?? attempt.missionId}</p>
                          <p className="mt-0.5 text-[0.625rem] text-ink-faint">
                            {attempt.runs.length} runs · {attempt.hintsUsed} hints
                          </p>
                        </td>
                        <td className="px-2 py-3">
                          <Chip
                            tone={
                              attempt.status === "completed"
                                ? "positive"
                                : attempt.status === "retry"
                                  ? "gold"
                                  : "neutral"
                            }
                          >
                            {attempt.status === "completed"
                              ? "Mastered"
                              : attempt.status === "retry"
                                ? "Retry"
                                : "In progress"}
                          </Chip>
                        </td>
                        <td className="numeric px-2 py-3 text-ink">
                          {attempt.evaluation ? formatValue(attempt.evaluation.total, 0) : "—"}
                        </td>
                        <td className="numeric px-2 py-3 text-ink">
                          {attempt.xpAwarded > 0 ? `+${attempt.xpAwarded}` : "—"}
                        </td>
                        <td className="numeric px-2 py-3 text-ink-faint">
                          {new Date(attempt.startedAt).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                        </td>
                        <td className="py-3 pl-2">
                          {attempt.evaluation ? (
                            <Link
                              href={`/results/${attempt.id}`}
                              className="inline-flex size-7 items-center justify-center rounded-md text-primary hover:bg-primary-soft"
                              aria-label={`Open feedback for ${mission?.title ?? "attempt"}`}
                            >
                              <ArrowRight className="size-4" aria-hidden="true" />
                            </Link>
                          ) : (
                            <Link
                              href={`/lab/${attempt.missionId}`}
                              className="inline-flex size-7 items-center justify-center rounded-md text-primary hover:bg-primary-soft"
                              aria-label={`Resume ${mission?.title ?? "mission"}`}
                            >
                              <ArrowRight className="size-4" aria-hidden="true" />
                            </Link>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="mt-4">
              <EmptyState
                icon={FlaskConical}
                title="No attempts yet"
                description="Choose a mission and run your first investigation to start your record."
                action={
                  <Link href="/missions" className={buttonStyles("primary", "md")}>
                    Browse missions
                  </Link>
                }
              />
            </div>
          )}
        </Panel>

        <Panel className="flex flex-col justify-between p-5 sm:p-6">
          <div>
            <PanelHeader
              eyebrow="By discipline"
              title="Reasoning strength"
              description="Average evaluation score across submitted attempts."
            />
            <div className="mt-5 space-y-4">
              {subjectAverages.map((row) => (
                <div key={row.subject} className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-sm text-ink-soft">
                      <span
                        className={cn(
                          "size-2 rounded-full",
                          row.subject === "physics" && "bg-physics",
                          row.subject === "chemistry" && "bg-chemistry",
                          row.subject === "biology" && "bg-biology",
                        )}
                        aria-hidden="true"
                      />
                      {SUBJECT_META[row.subject].label}
                    </span>
                    <span className="numeric text-xs text-ink-faint">
                      {row.count > 0 ? `${formatValue(row.value, 0)} / 100` : "No attempts yet"}
                    </span>
                  </div>
                  <Progress
                    value={row.value}
                    label={`${SUBJECT_META[row.subject].label} average`}
                    tone={row.subject}
                    size="sm"
                  />
                </div>
              ))}
            </div>
          </div>

          <p className="mt-5 border-t border-line pt-3 text-xs text-ink-faint">
            Submit conclusions in any subject to track reasoning progress across disciplines.
          </p>
        </Panel>
      </div>

      {/* Row 3: Full-Width Balanced Badges Shelf (3 Earned + 2 Locked) */}
      <Panel className="p-5 sm:p-6">
        <PanelHeader
          eyebrow="Badges"
          title="Habits you have built"
          description={`${earnedCount} of ${BADGES.length} reasoning milestones unlocked in this demo profile.`}
        />
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {BADGES.map((badge) => {
            const Icon = BADGE_ICONS[badge.icon];
            const earned = state.student.badgeIds.includes(badge.id);
            return (
              <div
                key={badge.id}
                className={cn(
                  "flex flex-col justify-between gap-3 rounded-xl border p-3.5",
                  earned
                    ? "border-line-strong bg-panel-soft"
                    : "border-dashed border-line bg-panel-soft/35 opacity-80",
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={cn(
                      "grid size-8 place-items-center rounded-md border",
                      earned ? "border-gold/30 bg-gold-soft text-gold" : "border-line bg-panel text-ink-faint",
                    )}
                  >
                    {earned ? (
                      <Icon className="size-4" aria-hidden="true" />
                    ) : (
                      <Lock className="size-3.5" aria-hidden="true" />
                    )}
                  </span>
                  <span
                    className={cn(
                      "text-[0.625rem] font-semibold uppercase tracking-[0.1em]",
                      earned ? "text-positive" : "text-ink-faint",
                    )}
                  >
                    {earned ? "Earned" : "Locked"}
                  </span>
                </div>

                <div>
                  <p className={cn("text-xs font-semibold", earned ? "text-ink" : "text-ink-soft")}>{badge.name}</p>
                  <p className="mt-1 text-[0.6875rem] leading-snug text-ink-faint">{badge.description}</p>
                </div>
              </div>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
