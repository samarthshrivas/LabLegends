"use client";

import Link from "next/link";
import {
  ArrowRight,
  Award,
  Clock,
  Eye,
  Flame,
  FlaskConical,
  Lock,
  Play,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trophy,
  Zap,
} from "lucide-react";
import { FirstTimerBanner } from "@/components/layout/first-timer-banner";
import { PageHeader } from "@/components/layout/page-header";
import { SubjectArtwork } from "@/components/marketing/subject-artwork";
import { MissionArtwork } from "@/components/mission/mission-artwork";
import { buttonStyles } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { MiniBars } from "@/components/ui/mini-bars";
import { Panel, PanelHeader } from "@/components/ui/panel";
import { Progress } from "@/components/ui/progress";
import { ScoreRing } from "@/components/ui/score-ring";
import { SubjectIcon, SubjectLabel } from "@/components/ui/subject-icon";
import { DEMO_WEEKLY_ACTIVITY } from "@/data/demo";
import { getMission, MISSIONS, SUBJECT_META } from "@/data/missions";
import { BADGES, badgeById, levelProgress } from "@/domain/rewards/rewards";
import { useDemoStore } from "@/lib/demo-store";
import type { BadgeDefinition, Subject } from "@/types/domain";

const BADGE_ICONS: Record<BadgeDefinition["icon"], typeof Eye> = {
  eye: Eye,
  sliders: SlidersHorizontal,
  search: Search,
  flask: FlaskConical,
  trophy: Trophy,
  spark: Sparkles,
};

const SUBJECTS: Subject[] = ["physics", "chemistry", "biology"];

export default function StudentHomePage() {
  const { state } = useDemoStore();
  const progress = levelProgress(state.student.xp);
  const activeAttempt = [...state.attempts]
    .filter((attempt) => attempt.status !== "completed")
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt))[0];
  const continueMission = getMission(activeAttempt?.missionId ?? "") ?? MISSIONS[0];

  const earnedBadges = state.student.badgeIds
    .map((id) => badgeById(id))
    .filter((badge): badge is BadgeDefinition => Boolean(badge));
  const nextLockedBadge = BADGES.find((badge) => !state.student.badgeIds.includes(badge.id));
  const weeklyTotal = DEMO_WEEKLY_ACTIVITY.reduce((sum, day) => sum + day.minutes, 0);

  const recommendedMissions = [
    ...MISSIONS.filter(
      (mission) => mission.id !== continueMission.id && !state.completedMissionIds.includes(mission.id),
    ),
    ...MISSIONS.filter(
      (mission) => mission.id !== continueMission.id && state.completedMissionIds.includes(mission.id),
    ),
  ].slice(0, 4);

  return (
    <div className="space-y-7">
      <PageHeader
        eyebrow="Mission control"
        title={`Good to see you, ${state.student.displayName.split(" ")[0]}.`}
        description="Every investigation starts with an anomaly. Continue your active lab or explore a new discipline."
        actions={
          <Link href="/missions" className={buttonStyles("outline", "md")}>
            Browse all 12 missions
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        }
      />

      <FirstTimerBanner />

      {/* Top Bento Row: Featured Active Mission + Level / Streak */}
      <section className="grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <Panel className="flex flex-col justify-between p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Chip tone="primary">
              <Play className="size-3" aria-hidden="true" />
              {activeAttempt ? "Continue investigation" : "Start your first investigation"}
            </Chip>
            <span className="numeric rounded-md border border-line bg-panel-soft px-2 py-0.5 text-[0.6875rem] text-ink-soft">
              {activeAttempt
                ? `${activeAttempt.runs.length} run${activeAttempt.runs.length === 1 ? "" : "s"} logged`
                : `${continueMission.estimatedMinutes} min`}
            </span>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-[1fr_200px] sm:items-center">
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                <SubjectLabel subject={continueMission.subject} />
                <span aria-hidden="true">·</span>
                <span className="numeric">{continueMission.codename.split("·")[0]?.trim()}</span>
              </div>
              <h2 className="mt-1.5 text-xl font-semibold text-ink sm:text-2xl">{continueMission.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{continueMission.hook}</p>
            </div>

            <div className="overflow-hidden rounded-lg border border-line">
              <MissionArtwork
                experimentModelId={continueMission.experimentModelId}
                subject={continueMission.subject}
              />
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
            <p className="text-xs text-ink-faint">{continueMission.concepts.slice(0, 3).join(" · ")}</p>
            <Link href={`/lab/${continueMission.id}`} className={buttonStyles("primary", "md")}>
              {activeAttempt ? "Resume mission" : "Start investigation"}
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </Panel>

        <Panel className="flex flex-col items-center justify-between gap-4 p-5 sm:p-6">
          <ScoreRing
            value={progress.intoLevel}
            max={progress.required}
            label={`Level ${progress.level}`}
            caption={`${progress.required - progress.intoLevel} XP to level ${progress.level + 1}`}
            size={138}
          />
          <div className="grid w-full grid-cols-3 divide-x divide-line border-t border-line pt-3.5 text-center">
            <div>
              <p className="numeric text-base font-semibold text-ink sm:text-lg">
                {state.student.xp.toLocaleString()}
              </p>
              <p className="text-[0.625rem] uppercase tracking-wider text-ink-faint">Total XP</p>
            </div>
            <div>
              <p className="numeric flex items-center justify-center gap-1 text-base font-semibold text-ink sm:text-lg">
                <Flame className="size-4 text-gold" aria-hidden="true" />
                {state.student.streak}
              </p>
              <p className="text-[0.625rem] uppercase tracking-wider text-ink-faint">Day streak</p>
            </div>
            <div>
              <p className="numeric text-base font-semibold text-ink sm:text-lg">
                {earnedBadges.length} / {BADGES.length}
              </p>
              <p className="text-[0.625rem] uppercase tracking-wider text-ink-faint">Badges</p>
            </div>
          </div>
        </Panel>
      </section>

      {/* Un-nested Standalone Subject Cards */}
      <section className="space-y-3.5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-primary">Choose a lab</p>
            <h2 className="mt-0.5 text-base font-semibold text-ink sm:text-lg">Your disciplines</h2>
          </div>
          <Link href="/missions" className="text-xs font-medium text-primary hover:underline">
            Explore all 12 →
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          {SUBJECTS.map((subject) => {
            const missions = MISSIONS.filter((mission) => mission.subject === subject);
            const completed = missions.filter((mission) => state.completedMissionIds.includes(mission.id)).length;
            return (
              <Link
                key={subject}
                href="/missions"
                className="panel group flex flex-col gap-3.5 p-4 transition-colors hover:border-line-strong hover:bg-panel-strong/20"
              >
                <SubjectArtwork subject={subject} />
                <div className="flex items-center gap-2.5">
                  <SubjectIcon subject={subject} size="sm" />
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink transition-colors group-hover:text-primary">
                      {SUBJECT_META[subject].label}
                    </p>
                    <p className="truncate text-[0.6875rem] text-ink-faint">{SUBJECT_META[subject].tagline}</p>
                  </div>
                </div>
                <div className="mt-auto space-y-1.5 border-t border-line pt-3">
                  <Progress
                    value={completed}
                    max={missions.length}
                    label={`${subject} missions completed`}
                    tone={subject}
                    size="sm"
                  />
                  <div className="flex items-center justify-between text-[0.6875rem] text-ink-faint">
                    <span className="numeric">
                      {completed} of {missions.length} mastered
                    </span>
                    <span className="font-medium text-primary">Open →</span>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* Balanced Row: Badges Showcase + Weekly Activity */}
      <section className="grid gap-4 lg:grid-cols-[1.45fr_1fr]">
        <Panel className="flex flex-col justify-between p-5 sm:p-6">
          <PanelHeader
            eyebrow="Recognition"
            title="Reasoning badges"
            description="Badges reward method quality and persistence, never speed."
            action={
              <Link href="/progress" className="text-xs font-medium text-primary hover:underline">
                View all {BADGES.length} →
              </Link>
            }
          />

          {earnedBadges.length > 0 ? (
            <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
              {earnedBadges.slice(0, nextLockedBadge ? 3 : 4).map((badge) => {
                const Icon = BADGE_ICONS[badge.icon] ?? BADGE_ICONS.spark;
                return (
                  <div
                    key={badge.id}
                    className="flex items-start gap-2.5 rounded-lg border border-line bg-panel-soft p-3"
                  >
                    <span className="grid size-8 shrink-0 place-items-center rounded-md border border-gold/25 bg-gold-soft text-gold">
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-ink">{badge.name}</p>
                      <p className="mt-0.5 line-clamp-2 text-[0.6875rem] leading-snug text-ink-faint">
                        {badge.description}
                      </p>
                    </div>
                  </div>
                );
              })}

              {nextLockedBadge ? (
                <div className="flex items-start gap-2.5 rounded-lg border border-dashed border-line-strong bg-panel-soft/45 p-3">
                  <span className="grid size-8 shrink-0 place-items-center rounded-md border border-line bg-panel text-ink-faint">
                    <Lock className="size-3.5" aria-hidden="true" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-semibold text-ink-soft">
                      Next: {nextLockedBadge.name}
                    </p>
                    <p className="mt-0.5 line-clamp-2 text-[0.6875rem] leading-snug text-ink-faint">
                      {nextLockedBadge.description}
                    </p>
                  </div>
                </div>
              ) : null}
            </div>
          ) : (
            <p className="mt-4 flex items-center gap-1.5 text-xs text-ink-faint">
              <Zap className="size-3.5 text-primary" aria-hidden="true" />
              Complete an investigation to earn your first reasoning badge.
            </p>
          )}
        </Panel>

        <Panel className="flex flex-col justify-between p-5 sm:p-6">
          <PanelHeader
            eyebrow="This week"
            title="Time in the lab"
            description="Minutes spent investigating in the demo record."
          />
          <MiniBars
            data={DEMO_WEEKLY_ACTIVITY.map((day) => ({ label: day.day, value: day.minutes }))}
            label="Minutes spent investigating this week"
            className="mt-4"
          />
          <p className="numeric mt-4 border-t border-line pt-3 text-xs text-ink-faint">
            {weeklyTotal} min total across this week’s synthetic log
          </p>
        </Panel>
      </section>

      {/* Recommended Next Grid */}
      <section className="space-y-3.5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-ink sm:text-lg">Recommended next</h2>
          <Link href="/missions" className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline">
            All {MISSIONS.length} missions
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-3.5 md:grid-cols-2">
          {recommendedMissions.map((mission) => {
            const done = state.completedMissionIds.includes(mission.id);
            return (
              <Link
                key={mission.id}
                href={`/missions/${mission.id}`}
                className="panel group flex items-center gap-4 p-4 transition-colors hover:border-line-strong hover:bg-panel-strong/20"
              >
                <div className="hidden w-24 shrink-0 overflow-hidden rounded-md border border-line sm:block">
                  <MissionArtwork experimentModelId={mission.experimentModelId} subject={mission.subject} />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5 text-[0.625rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                    <SubjectLabel subject={mission.subject} />
                    <span aria-hidden="true">·</span>
                    <span className="numeric inline-flex items-center gap-1">
                      <Clock className="size-3" aria-hidden="true" />
                      {mission.estimatedMinutes} min
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="numeric">{mission.baseXp} XP</span>
                    {done ? (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-positive">Mastered</span>
                      </>
                    ) : null}
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-ink transition-colors group-hover:text-primary">
                    {mission.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-ink-soft">{mission.hook}</p>
                </div>
                <ArrowRight
                  className="size-4 shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
                  aria-hidden="true"
                />
              </Link>
            );
          })}
        </div>
      </section>

      <p className="flex items-center gap-2 text-xs text-ink-faint">
        <Award className="size-3.5 text-gold" aria-hidden="true" />
        Demo profile: {state.student.displayName} · Grades {state.student.gradeBand} · synthetic data
      </p>
    </div>
  );
}
