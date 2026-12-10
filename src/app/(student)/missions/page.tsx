"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Compass, Search, X } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { MissionCard } from "@/components/mission/mission-card";
import { Button, buttonStyles } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/section";
import { SubjectLabel } from "@/components/ui/subject-icon";
import { MISSIONS, UPCOMING_MISSIONS } from "@/data/missions";
import { useDemoStore } from "@/lib/demo-store";
import { cn } from "@/lib/utils";
import type { Difficulty, Subject } from "@/types/domain";

type SubjectFilter = Subject | "all";
type DifficultyFilter = Difficulty | "all";

const SUBJECT_FILTERS: { id: SubjectFilter; label: string }[] = [
  { id: "all", label: "All subjects" },
  { id: "physics", label: "Physics" },
  { id: "chemistry", label: "Chemistry" },
  { id: "biology", label: "Biology" },
];

const DIFFICULTY_FILTERS: { id: DifficultyFilter; label: string }[] = [
  { id: "all", label: "Any level" },
  { id: "starter", label: "Starter" },
  { id: "core", label: "Core" },
  { id: "challenge", label: "Challenge" },
];

export default function MissionsPage() {
  const { state } = useDemoStore();
  const [subject, setSubject] = useState<SubjectFilter>("all");
  const [difficulty, setDifficulty] = useState<DifficultyFilter>("all");
  const [query, setQuery] = useState("");

  const subjectCounts = useMemo(
    () => ({
      all: MISSIONS.length,
      physics: MISSIONS.filter((m) => m.subject === "physics").length,
      chemistry: MISSIONS.filter((m) => m.subject === "chemistry").length,
      biology: MISSIONS.filter((m) => m.subject === "biology").length,
    }),
    [],
  );

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return MISSIONS.filter((mission) => {
      if (subject !== "all" && mission.subject !== subject) return false;
      if (difficulty !== "all" && mission.difficulty !== difficulty) return false;
      if (!needle) return true;
      return [mission.title, mission.hook, mission.objective, ...mission.concepts]
        .join(" ")
        .toLowerCase()
        .includes(needle);
    });
  }, [subject, difficulty, query]);

  const hasFilters = subject !== "all" || difficulty !== "all" || query.trim().length > 0;

  const clearFilters = () => {
    setSubject("all");
    setDifficulty("all");
    setQuery("");
  };

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Mission catalogue"
        title="Choose your next mystery"
        description="Each investigation pairs an interactive 2D instrument with hypothesis commitment and rubric feedback."
        actions={
          <Link href="/student" className={buttonStyles("outline", "md")}>
            Back to home
          </Link>
        }
      />

      {/* Sleek studio filter toolbar */}
      <section className="space-y-3" aria-label="Mission filters">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 sm:max-w-md">
            <label htmlFor="mission-search" className="sr-only">
              Search missions
            </label>
            <Search
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-ink-faint"
              aria-hidden="true"
            />
            <input
              id="mission-search"
              name="mission-search"
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search title, concept, or phenomenon…"
              className="h-9 w-full rounded-lg border border-line bg-panel pl-9 pr-4 text-sm text-ink placeholder:text-ink-faint/70 focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-3 text-xs text-ink-faint">
            <span>
              <span className="numeric font-semibold text-ink">{filtered.length}</span> of {MISSIONS.length} simulated
              labs
            </span>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center gap-1 rounded-md border border-line bg-panel px-2.5 py-1 text-xs font-medium text-ink-soft hover:border-line-strong hover:text-ink"
              >
                <X className="size-3.5" aria-hidden="true" />
                Reset
              </button>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-y border-line py-2.5">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by subject">
            {SUBJECT_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                aria-pressed={subject === filter.id}
                onClick={() => setSubject(filter.id)}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
                  subject === filter.id
                    ? "bg-primary-soft text-primary"
                    : "text-ink-soft hover:bg-panel-soft hover:text-ink",
                )}
              >
                <span>{filter.label}</span>
                <span className="numeric text-[0.6875rem] opacity-75">{subjectCounts[filter.id]}</span>
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Filter by difficulty">
            {DIFFICULTY_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                aria-pressed={difficulty === filter.id}
                onClick={() => setDifficulty(filter.id)}
                className={cn(
                  "rounded-md border px-2.5 py-1 text-xs font-medium transition-colors",
                  difficulty === filter.id
                    ? "border-line-strong bg-panel-strong text-ink"
                    : "border-transparent text-ink-faint hover:bg-panel-soft hover:text-ink-soft",
                )}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {filtered.length > 0 ? (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((mission) => (
            <MissionCard
              key={mission.id}
              mission={mission}
              completed={state.completedMissionIds.includes(mission.id)}
              attempts={state.attempts.filter((attempt) => attempt.missionId === mission.id).length}
            />
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Compass}
          title="No missions match those filters"
          description="Try a different subject, difficulty or search term. Every mission stays available — nothing is locked by level."
          action={
            <Button onClick={clearFilters} variant="outline">
              Reset filters
            </Button>
          }
        />
      )}

      {/* Quiet roadmap shelf */}
      <section className="space-y-3 border-t border-line pt-7">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-sm font-semibold text-ink">Planned next in roadmap</h2>
          <p className="text-xs text-ink-faint">Shown for curriculum transparency — not playable yet.</p>
        </div>

        <div className="grid divide-y divide-line overflow-hidden rounded-xl border border-line bg-panel-soft/45 md:grid-cols-3 md:divide-x md:divide-y-0">
          {UPCOMING_MISSIONS.map((mission) => (
            <div key={mission.id} className="space-y-1.5 p-4">
              <div className="flex items-center justify-between gap-2 text-[0.6875rem] uppercase tracking-[0.1em]">
                <SubjectLabel subject={mission.subject} />
                <span className="text-ink-faint">Planned</span>
              </div>
              <h3 className="text-sm font-semibold text-ink">{mission.title}</h3>
              <p className="text-xs leading-relaxed text-ink-faint">{mission.teaser}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
