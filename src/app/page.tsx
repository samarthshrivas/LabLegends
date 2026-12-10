import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Award,
  BookOpen,
  ChartLine,
  CircleCheck,
  Eye,
  FileSpreadsheet,
  FlaskConical,
  Lightbulb,
  Repeat2,
  Search,
  ShieldCheck,
  Target,
  Users,
} from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { HeroExhibit } from "@/components/marketing/hero-exhibit";
import { SubjectArtwork } from "@/components/marketing/subject-artwork";
import { buttonStyles } from "@/components/ui/button";
import { Chip } from "@/components/ui/chip";
import { SectionHeading } from "@/components/ui/section";
import { SubjectIcon } from "@/components/ui/subject-icon";
import { MISSIONS, SUBJECT_META, UPCOMING_MISSIONS } from "@/data/missions";
import type { Subject } from "@/types/domain";

const SUBJECTS: Subject[] = ["physics", "chemistry", "biology"];

const LOOP_STEPS = [
  {
    n: "01",
    phase: "Notice",
    title: "Observe",
    body: "Inspect the anomalous telemetry or lab specimen before touching a dial.",
    icon: Eye,
  },
  {
    n: "02",
    phase: "Frame",
    title: "Question",
    body: "Isolate which variable could explain the discrepancy in the system.",
    icon: Search,
  },
  {
    n: "03",
    phase: "Commit",
    title: "Hypothesize",
    body: "Write a testable prediction and mechanism before the Run button unlocks.",
    icon: Lightbulb,
  },
  {
    n: "04",
    phase: "Test",
    title: "Experiment",
    body: "Change one variable while holding another steady across fair comparison runs.",
    icon: FlaskConical,
  },
  {
    n: "05",
    phase: "Decide",
    title: "Analyze",
    body: "Compare logged trials and cite specific measured evidence to support your claim.",
    icon: ChartLine,
  },
  {
    n: "06",
    phase: "Earn",
    title: "Reward",
    body: "Receive transparent criterion scores, XP, and badges for reasoning quality — never speed.",
    icon: Award,
  },
  {
    n: "07",
    phase: "Continue",
    title: "Observe again",
    body: "Use the resolved clue or constructive feedback to retry freely or open the next lab.",
    icon: Repeat2,
  },
];

const RUBRIC_CRITERIA = [
  { label: "Prediction clarity", weight: 20 },
  { label: "Scientific justification", weight: 25 },
  { label: "Experimental control", weight: 20 },
  { label: "Evidence use", weight: 20 },
  { label: "Conclusion & reflection", weight: 15 },
];

const TRACKED_MISCONCEPTIONS = [
  "Changing two variables together",
  "Confusing rate with capacity",
  "Endpoint overshoot in titration",
  "Omitting run values in claims",
];

function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-md">
      <div className="container-page flex h-14 items-center justify-between gap-4">
        <BrandMark />
        <nav aria-label="Marketing" className="hidden items-center gap-7 md:flex">
          <Link href="#how-it-works" className="text-sm text-ink-soft transition-colors hover:text-ink">
            Method
          </Link>
          <Link href="#subjects" className="text-sm text-ink-soft transition-colors hover:text-ink">
            Subjects
          </Link>
          <Link href="#reasoning" className="text-sm text-ink-soft transition-colors hover:text-ink">
            Reasoning
          </Link>
          <Link href="#teachers" className="text-sm text-ink-soft transition-colors hover:text-ink">
            For teachers
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link href="/login" className={buttonStyles("primary", "sm")}>
            Enter lab
            <ArrowRight className="size-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="relative border-b border-line bg-canvas">
      <div className="container-page grid gap-10 py-12 lg:grid-cols-[0.88fr_1.12fr] lg:items-center lg:gap-12 lg:py-16">
        <div className="animate-rise space-y-6">
          <div className="inline-flex items-center gap-2 rounded-md border border-line bg-panel px-2.5 py-1 text-xs font-medium text-ink-soft">
            <span className="size-1.5 rounded-full bg-primary" aria-hidden="true" />
            Grades 6–12 · Physics · Chemistry · Biology
          </div>

          <h1 className="max-w-xl text-4xl font-semibold leading-[1.06] tracking-[-0.032em] text-ink sm:text-5xl lg:text-[3.35rem]">
            Science is a mystery.{" "}
            <span className="block text-primary">Solve it with evidence.</span>
          </h1>

          <p className="max-w-lg text-base leading-relaxed text-ink-soft">
            LabLegends turns learners into investigators. Test real physical and chemical variables on interactive
            instruments, commit to a hypothesis before running, and earn credit for scientific reasoning — never for
            guessing fast.
          </p>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link href="/login" className={buttonStyles("primary", "lg")}>
              Start investigating
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/missions" className={buttonStyles("outline", "lg")}>
              Browse 12 missions
              <ArrowUpRight className="size-4" aria-hidden="true" />
            </Link>
            <Link href="/tutorial" className={buttonStyles("ghost", "lg")}>
              <BookOpen className="size-4" aria-hidden="true" />
              3-min guide
            </Link>
          </div>

          <p className="flex items-center gap-2 text-xs text-ink-faint">
            <ShieldCheck className="size-3.5 shrink-0 text-positive" aria-hidden="true" />
            Demo mode requires no account. All learner profiles and records are synthetic and stored locally.
          </p>
        </div>

        <div className="animate-rise">
          <HeroExhibit />
        </div>
      </div>
    </section>
  );
}

function PrincipleStrip() {
  const principles = [
    {
      index: "12 LABS",
      text: "Deterministic 2D simulations across Physics, Chemistry & Biology.",
    },
    {
      index: "FAIR TESTS",
      text: "Hypotheses lock in before runs; zero speed bonuses ever awarded.",
    },
    {
      index: "FREE RETRIES",
      text: "Progressive hints and unlimited attempts never reduce XP.",
    },
  ];
  return (
    <section className="border-b border-line bg-panel-soft/45">
      <div className="container-page grid divide-y divide-line md:grid-cols-3 md:divide-x md:divide-y-0">
        {principles.map((item) => (
          <div key={item.index} className="flex items-baseline gap-3 py-4 md:px-6 md:first:pl-0 md:last:pr-0">
            <span className="numeric shrink-0 text-[0.6875rem] font-semibold tracking-[0.14em] text-primary">
              {item.index}
            </span>
            <p className="text-xs leading-relaxed text-ink-soft">{item.text}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function LoopSection() {
  return (
    <section id="how-it-works" className="container-page scroll-mt-20 py-16 lg:py-22">
      <div className="grid gap-10 lg:grid-cols-[0.84fr_1.16fr] lg:gap-14">
        <div className="space-y-6 lg:sticky lg:top-20 lg:self-start">
          <SectionHeading
            eyebrow="The learning loop"
            title="Seven deliberate moves per investigation"
            description="Every mission enforces the same sequence so fair-testing and citing evidence become automatic habits rather than test-prep tricks."
          />

          <div className="panel space-y-3 p-4 sm:p-5">
            <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.14em] text-primary">
              Defining sequence
            </p>
            <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-ink">
              {["Observe", "Question", "Hypothesize", "Experiment", "Analyze", "Reward", "Observe"].map((move, idx) => (
                <span key={`${move}-${idx}`} className="inline-flex items-center gap-1.5">
                  <span className="rounded-md border border-line bg-panel-soft px-2 py-0.5 text-ink-soft">
                    {move}
                  </span>
                  {idx < 6 ? <span className="text-ink-faint">→</span> : null}
                </span>
              ))}
            </div>
            <p className="text-xs leading-relaxed text-ink-faint">
              Run controls remain gated until Step 03 (Hypothesize) records both a testable prediction and a reason.
            </p>
          </div>
        </div>

        <ol className="divide-y divide-line border-y border-line">
          {LOOP_STEPS.map((step) => {
            const Icon = step.icon;
            return (
              <li
                key={step.n}
                className="flex flex-col gap-3 py-4 transition-colors sm:flex-row sm:items-center sm:justify-between sm:gap-5 sm:py-4.5"
              >
                <div className="flex items-start gap-3.5 sm:items-center">
                  <span className="numeric w-7 shrink-0 text-xs font-semibold text-ink-faint">{step.n}</span>
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg border border-primary/25 bg-primary-soft text-primary">
                    <Icon className="size-4" aria-hidden="true" />
                  </span>
                  <div>
                    <h3 className="text-sm font-semibold text-ink">{step.title}</h3>
                    <p className="mt-0.5 text-xs leading-relaxed text-ink-soft sm:text-sm">{step.body}</p>
                  </div>
                </div>
                <span className="numeric ml-10 shrink-0 self-start rounded-md border border-line bg-panel-soft px-2 py-0.5 text-[0.6875rem] font-medium uppercase tracking-[0.1em] text-ink-faint sm:ml-0 sm:self-center">
                  {step.phase}
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}

function SubjectsSection() {
  return (
    <section id="subjects" className="scroll-mt-20 border-y border-line bg-panel-soft/40">
      <div className="container-page py-16 lg:py-22">
        <SectionHeading
          eyebrow="Three labs, one method"
          title="Pick a discipline. Keep the reasoning."
          description="Four interactive 2D investigations in Physics, Chemistry, and Biology — documented models, calibrated instruments, and shared scoring standards."
          action={
            <Link href="/missions" className={buttonStyles("outline", "md")}>
              See all 12 missions
              <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          }
        />

        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {SUBJECTS.map((subject) => {
            const meta = SUBJECT_META[subject];
            const subjectMissions = MISSIONS.filter((mission) => mission.subject === subject);
            const featured = subjectMissions.slice(0, 2);
            const hasPendingReview = subjectMissions.some((m) => m.reviewStatus === "pending-subject-review");

            return (
              <Link
                key={subject}
                href="/missions"
                className="panel group flex flex-col gap-4 p-4 transition-colors hover:border-line-strong hover:bg-panel-strong/25 sm:p-5"
              >
                <SubjectArtwork subject={subject} />

                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <SubjectIcon subject={subject} size="md" />
                    <div>
                      <h3 className="text-base font-semibold text-ink">{meta.label}</h3>
                      <p className="text-[0.6875rem] font-medium uppercase tracking-[0.12em] text-ink-faint">
                        {meta.tagline}
                      </p>
                    </div>
                  </div>
                  <ArrowUpRight
                    className="size-4 shrink-0 text-ink-faint transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-ink"
                    aria-hidden="true"
                  />
                </div>

                <p className="text-sm leading-relaxed text-ink-soft">{meta.blurb}</p>

                <div className="flex flex-wrap gap-1.5">
                  {featured.map((mission) => (
                    <span
                      key={mission.id}
                      className="rounded-md border border-line bg-panel-soft px-2 py-0.5 text-[0.6875rem] text-ink-soft"
                    >
                      {mission.title}
                    </span>
                  ))}
                  {hasPendingReview ? (
                    <span className="rounded-md border border-gold/30 bg-gold-soft px-2 py-0.5 text-[0.6875rem] text-gold">
                      Pending review
                    </span>
                  ) : null}
                </div>

                <div className="mt-auto flex items-center justify-between border-t border-line pt-3.5 text-xs text-ink-faint">
                  <span className="numeric">{subjectMissions.length} playable labs</span>
                  <span className="font-medium text-primary">Explore {meta.label.toLowerCase()} →</span>
                </div>
              </Link>
            );
          })}
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-2">
          <span className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-faint">
            Planned next
          </span>
          {UPCOMING_MISSIONS.map((mission) => (
            <span
              key={mission.id}
              className="rounded-md border border-line bg-panel px-2.5 py-1 text-xs text-ink-faint"
              title={mission.teaser}
            >
              {mission.title}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

function ReasoningSection() {
  return (
    <section id="reasoning" className="container-page scroll-mt-20 py-16 lg:py-22">
      <div className="grid gap-10 lg:grid-cols-2 lg:items-center lg:gap-14">
        <div className="space-y-5">
          <SectionHeading
            eyebrow="Reasoning over guessing"
            title="A lucky guess is not a scientific investigation"
            description="Deterministic rule evaluation scores each criterion transparently. Learners see why a method worked and one actionable improvement for their next attempt."
          />
          <ul className="space-y-3">
            <li className="flex gap-2.5 text-sm text-ink-soft">
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-positive" aria-hidden="true" />
              A wrong-but-testable prediction keeps full marks when backed by controlled trials.
            </li>
            <li className="flex gap-2.5 text-sm text-ink-soft">
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-positive" aria-hidden="true" />
              Guessing the answer without citing logged evidence cannot pass the rubric.
            </li>
            <li className="flex gap-2.5 text-sm text-ink-soft">
              <CircleCheck className="mt-0.5 size-4 shrink-0 text-positive" aria-hidden="true" />
              Progressive hints and unlimited retries never reduce earned XP.
            </li>
          </ul>
        </div>

        <div className="panel overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-3.5">
            <div className="flex items-center gap-2">
              <Target className="size-4 text-primary" aria-hidden="true" />
              <span className="text-sm font-semibold text-ink">Evaluation specimen · Deterministic rubric</span>
            </div>
            <Chip tone="positive">Fair test verified</Chip>
          </div>

          <div className="space-y-3.5 p-5">
            {RUBRIC_CRITERIA.map((criterion) => (
              <div key={criterion.label} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-ink-soft">{criterion.label}</span>
                  <span className="numeric font-semibold text-primary">{criterion.weight}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-panel-strong">
                  <div
                    className="h-full rounded-full bg-primary"
                    style={{ width: `${criterion.weight * 3.4}%` }}
                    aria-hidden="true"
                  />
                </div>
              </div>
            ))}

            <div className="mt-2 rounded-lg border border-primary/25 bg-primary-soft/55 p-3.5">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-primary">
                Constructive rule feedback
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-ink sm:text-sm">
                “You held voltage at 12 V while changing resistance — that is a fair test. Next, quote one current value
                from your run history to support the claim.”
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function TeacherSection() {
  return (
    <section id="teachers" className="scroll-mt-20 border-t border-line bg-panel-soft/40">
      <div className="container-page grid gap-10 py-16 lg:grid-cols-2 lg:items-center lg:gap-14 lg:py-20">
        <div className="space-y-5">
          <SectionHeading
            eyebrow="For teachers"
            title="See the thinking, not just the score"
            description="Class analytics highlight completion, reasoning mastery across criteria, and recurring misconceptions using synthetic demo cohorts."
          />
          <Link href="/teacher" className={buttonStyles("primary", "md")}>
            Open teacher demo
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="panel overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-5 py-3.5">
            <div className="flex items-center gap-2 text-xs font-medium text-ink-soft">
              <Users className="size-4 text-primary" aria-hidden="true" />
              <span>Synthetic demo cohort · 3 classes · 71 learners</span>
            </div>
            <span className="inline-flex items-center gap-1 rounded-md border border-line bg-panel-soft px-2 py-0.5 text-[0.6875rem] text-ink-faint">
              <FileSpreadsheet className="size-3" aria-hidden="true" />
              CSV export
            </span>
          </div>

          <div className="space-y-4 p-5">
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="text-xs font-medium text-ink-soft">Average cohort reasoning mastery</span>
                <span className="numeric text-xl font-semibold text-ink">68%</span>
              </div>
              <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-panel-strong">
                <div className="h-full w-[68%] rounded-full bg-positive" aria-hidden="true" />
              </div>
            </div>

            <div className="border-t border-line pt-4">
              <p className="text-[0.6875rem] font-semibold uppercase tracking-[0.12em] text-ink-faint">
                Tracked misconception patterns
              </p>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {TRACKED_MISCONCEPTIONS.map((item) => (
                  <span
                    key={item}
                    className="rounded-md border border-line bg-panel-soft px-2.5 py-1 text-xs text-ink-soft"
                  >
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function SiteFooter() {
  return (
    <footer className="border-t border-line bg-canvas-deep">
      <div className="container-page flex flex-col gap-4 py-7 sm:flex-row sm:items-center sm:justify-between">
        <BrandMark />
        <p className="max-w-xl text-xs leading-relaxed text-ink-faint">
          Prototype build. Simulations are idealised teaching models; no validated learning outcomes, certification, or
          patent approval is claimed. All demo people and data are synthetic.
        </p>
        <Link href="/login" className="shrink-0 text-xs font-medium text-primary hover:underline">
          Enter demo →
        </Link>
      </div>
    </footer>
  );
}

export default function HomePage() {
  return (
    <div className="flex min-h-screen flex-col">
      <SiteHeader />
      <main className="flex-1">
        <Hero />
        <PrincipleStrip />
        <LoopSection />
        <SubjectsSection />
        <ReasoningSection />
        <TeacherSection />
      </main>
      <SiteFooter />
    </div>
  );
}
