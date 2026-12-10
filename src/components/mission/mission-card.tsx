import Link from "next/link";
import { ArrowRight, CircleCheck, Clock, Zap } from "lucide-react";
import { MissionArtwork } from "@/components/mission/mission-artwork";
import { Chip } from "@/components/ui/chip";
import { SubjectLabel } from "@/components/ui/subject-icon";
import { cn } from "@/lib/utils";
import type { Mission } from "@/types/domain";

const DIFFICULTY_LABEL: Record<Mission["difficulty"], string> = {
  starter: "Starter",
  core: "Core",
  challenge: "Challenge",
};

/** Architectural catalogue card featuring per-experiment SVG apparatus artwork. */
export function MissionCard({
  mission,
  completed = false,
  attempts = 0,
  className,
}: {
  mission: Mission;
  completed?: boolean;
  attempts?: number;
  className?: string;
}) {
  const missionCode = mission.codename.split("·")[0]?.trim() ?? "";

  return (
    <Link
      href={`/missions/${mission.id}`}
      className={cn(
        "panel group flex flex-col overflow-hidden transition-colors duration-150 hover:border-line-strong hover:bg-panel-strong/20",
        className,
      )}
    >
      <div className="relative border-b border-line">
        <MissionArtwork experimentModelId={mission.experimentModelId} subject={mission.subject} />
        {completed ? (
          <div className="absolute right-3 top-2.5">
            <Chip tone="positive">
              <CircleCheck className="size-3" aria-hidden="true" />
              Mastered
            </Chip>
          </div>
        ) : mission.reviewStatus === "pending-subject-review" ? (
          <div className="absolute right-3 top-2.5">
            <Chip tone="gold">Pending review</Chip>
          </div>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-2.5 p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-1.5 text-[0.6875rem] font-semibold uppercase tracking-[0.1em] text-ink-faint">
          <span className="numeric">{missionCode}</span>
          <span aria-hidden="true">·</span>
          <SubjectLabel subject={mission.subject} />
          <span aria-hidden="true">·</span>
          <span>{DIFFICULTY_LABEL[mission.difficulty]}</span>
        </div>

        <h3 className="text-base font-semibold leading-snug text-ink transition-colors group-hover:text-primary">
          {mission.title}
        </h3>

        <p className="text-sm leading-relaxed text-ink-soft">{mission.hook}</p>

        <p className="truncate text-xs text-ink-faint">{mission.concepts.slice(0, 3).join(" · ")}</p>

        <div className="mt-auto flex items-center justify-between gap-3 border-t border-line pt-3 text-xs text-ink-faint">
          <div className="flex items-center gap-3">
            <span className="numeric inline-flex items-center gap-1">
              <Clock className="size-3.5" aria-hidden="true" />
              {mission.estimatedMinutes} min
            </span>
            <span className="numeric inline-flex items-center gap-1">
              <Zap className="size-3.5 text-gold" aria-hidden="true" />
              {mission.baseXp} XP
            </span>
          </div>

          <span className="inline-flex items-center gap-1 font-medium text-primary">
            {attempts > 0 ? `${attempts} attempt${attempts === 1 ? "" : "s"}` : "Investigate"}
            <ArrowRight
              className="size-3.5 transition-transform group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </span>
        </div>
      </div>
    </Link>
  );
}
