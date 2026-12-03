"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import {
  Award,
  BookOpen,
  ChartLine,
  ChevronRight,
  Compass,
  FileText,
  Flame,
  GraduationCap,
  House,
  LogOut,
  Menu,
  X,
  type LucideIcon,
} from "lucide-react";
import { BrandMark } from "@/components/layout/brand-mark";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { DemoBanner } from "@/components/layout/demo-banner";
import { Progress } from "@/components/ui/progress";
import { useDemoStore } from "@/lib/demo-store";
import { useSession } from "@/lib/auth/session-provider";
import { levelProgress } from "@/domain/rewards/rewards";
import { DEMO_CLASSES } from "@/data/demo";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  description: string;
}

const STUDENT_NAV: NavItem[] = [
  { href: "/student", label: "Home", icon: House, description: "Mission control" },
  { href: "/missions", label: "Missions", icon: Compass, description: "12 investigations" },
  { href: "/progress", label: "Progress", icon: Award, description: "XP, badges & log" },
  { href: "/tutorial", label: "Guide", icon: BookOpen, description: "3-min walkthrough" },
];

const TEACHER_NAV: NavItem[] = [
  { href: "/teacher", label: "Overview", icon: ChartLine, description: "Class analytics" },
  { href: "/teacher/reports", label: "Reports", icon: FileText, description: "Cohort & CSV export" },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/teacher") return pathname === "/teacher" || pathname.startsWith("/teacher/class");
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ items, onNavigate }: { items: NavItem[]; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Primary" className="space-y-1">
      {items.map((item) => {
        const active = isActive(pathname, item.href);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "group flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm transition-colors",
              active
                ? "bg-primary-soft text-ink ring-1 ring-inset ring-primary/25"
                : "text-ink-soft hover:bg-panel-soft hover:text-ink",
            )}
          >
            <span
              className={cn(
                "grid size-7 shrink-0 place-items-center rounded-md border transition-colors",
                active
                  ? "border-primary/30 bg-primary/15 text-primary"
                  : "border-line bg-panel-soft text-ink-faint group-hover:text-ink-soft",
              )}
            >
              <Icon className="size-3.5" aria-hidden="true" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-medium leading-tight">{item.label}</span>
              <span className="block truncate text-[0.6875rem] text-ink-faint">{item.description}</span>
            </span>
            {active ? <ChevronRight className="size-3.5 shrink-0 text-primary" aria-hidden="true" /> : null}
          </Link>
        );
      })}
    </nav>
  );
}

function ProfileCard({ isTeacherRoute }: { isTeacherRoute: boolean }) {
  const { mode, profile, user } = useSession();
  const { state } = useDemoStore();
  const isSupabase = mode === "supabase";

  if (!isSupabase && isTeacherRoute) {
    const teacherName = state.role === "teacher" ? state.student.displayName : "Ms. Rivera";
    const totalStudents = DEMO_CLASSES.reduce((sum, item) => sum + item.studentCount, 0);
    return (
      <div className="rounded-xl border border-line bg-panel p-3">
        <div className="flex items-center gap-2.5">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-accent-soft text-xs font-semibold text-accent">
            <GraduationCap className="size-4" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-ink">{teacherName}</p>
            <p className="text-[0.6875rem] text-ink-faint">
              Teacher preview · {DEMO_CLASSES.length} classes
            </p>
          </div>
        </div>
        <p className="numeric mt-2.5 border-t border-line pt-2 text-[0.6875rem] text-ink-faint">
          {totalStudents} synthetic learners
        </p>
      </div>
    );
  }

  const displayName = isSupabase
    ? profile?.displayName ?? user?.displayName ?? "Learner"
    : state.student.displayName;
  const role = isSupabase ? profile?.role ?? user?.role ?? "student" : state.role;
  const progress = levelProgress(state.student.xp);
  const initials = displayName
    .split(" ")
    .map((part) => part[0])
    .slice(0, 2)
    .join("");

  return (
    <div className="rounded-xl border border-line bg-panel p-3">
      <div className="flex items-center gap-2.5">
        <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary-soft text-xs font-semibold text-primary">
          {initials || "LL"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-ink">{displayName}</p>
          <p className="numeric text-[0.6875rem] text-ink-faint">
            {isSupabase
              ? `${role === "teacher" ? "Teacher" : "Student"} · signed in`
              : `Lvl ${progress.level} · ${state.student.xp.toLocaleString()} XP`}
          </p>
        </div>
        {isSupabase ? null : (
          <span className="inline-flex items-center gap-1 rounded-md bg-gold-soft px-1.5 py-0.5 text-[0.625rem] font-semibold text-gold">
            <Flame className="size-3" aria-hidden="true" />
            {state.student.streak}
          </span>
        )}
      </div>
      {isSupabase ? null : (
        <Progress
          value={progress.intoLevel}
          max={progress.required}
          label={`Progress to level ${progress.level + 1}`}
          size="sm"
          className="mt-2.5"
        />
      )}
    </div>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { mode, signOut: sessionSignOut } = useSession();
  const { signOut: demoSignOut } = useDemoStore();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const isTeacher = pathname.startsWith("/teacher");
  const navItems = isTeacher ? TEACHER_NAV : STUDENT_NAV;
  const canSwitchWorkspace = mode === "demo";

  useEffect(() => {
    if (!menuOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  const handleSignOut = async () => {
    if (signingOut) return;

    if (mode === "demo") {
      demoSignOut();
      router.push("/login");
      return;
    }

    setSigningOut(true);
    setSignOutError(null);
    const signedOut = await sessionSignOut();
    setSigningOut(false);

    if (signedOut) {
      router.push("/login");
      return;
    }

    setSignOutError("We couldn't sign you out. Please try again.");
  };

  const sidebarInner = (onNavigate?: () => void) => (
    <div className="flex h-full flex-col gap-4 p-3.5">
      <div className="flex items-center justify-between px-1 pt-0.5">
        <BrandMark />
        {onNavigate ? (
          <button
            type="button"
            onClick={onNavigate}
            aria-label="Close navigation"
            className="grid size-8 place-items-center rounded-lg border border-line text-ink-soft hover:border-line-strong hover:text-ink"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        ) : null}
      </div>

      <ProfileCard isTeacherRoute={isTeacher} />

      <div className="flex-1 space-y-5 overflow-y-auto pt-1">
        <div>
          <p className="mb-1.5 px-2.5 text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-ink-faint">
            {isTeacher ? "Teaching" : "Investigating"}
          </p>
          <NavLinks items={navItems} onNavigate={onNavigate} />
        </div>

        {canSwitchWorkspace ? (
          <div>
            <p className="mb-1.5 px-2.5 text-[0.625rem] font-semibold uppercase tracking-[0.16em] text-ink-faint">
              Switch workspace
            </p>
            <Link
              href={isTeacher ? "/student" : "/teacher"}
              onClick={onNavigate}
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-sm text-ink-soft transition-colors hover:bg-panel-soft hover:text-ink"
            >
              <span className="grid size-7 shrink-0 place-items-center rounded-md border border-line bg-panel-soft text-ink-faint">
                {isTeacher ? (
                  <House className="size-3.5" aria-hidden="true" />
                ) : (
                  <GraduationCap className="size-3.5" aria-hidden="true" />
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-medium leading-tight">
                  {isTeacher ? "Student view" : "Teacher view"}
                </span>
                <span className="block text-[0.6875rem] text-ink-faint">
                  {isTeacher ? "Return to missions" : "Class analytics demo"}
                </span>
              </span>
            </Link>
          </div>
        ) : null}
      </div>

      <div className="border-t border-line pt-3">
        <button
          type="button"
          onClick={handleSignOut}
          disabled={signingOut}
          aria-busy={signingOut}
          className={cn(
            "flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-sm text-ink-soft transition-colors",
            "hover:bg-panel-soft hover:text-ink",
            "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary",
            "disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:bg-transparent disabled:hover:text-ink-soft",
          )}
        >
          <LogOut className="size-4" aria-hidden="true" />
          {signingOut ? "Signing out…" : "Sign out"}
        </button>
        {signOutError ? (
          <p role="alert" className="mt-1 px-2 text-[0.6875rem] leading-snug text-negative">
            {signOutError}
          </p>
        ) : null}
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-canvas">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-lg focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-ink"
      >
        Skip to content
      </a>

      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[15.5rem] border-r border-line bg-canvas-deep lg:flex lg:flex-col">
        {sidebarInner()}
      </aside>

      {menuOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="Close navigation overlay"
            onClick={() => setMenuOpen(false)}
            className="absolute inset-0 bg-canvas-deep/80 backdrop-blur-sm"
          />
          <div className="absolute inset-y-0 left-0 w-[17rem] max-w-[85vw] border-r border-line bg-canvas-deep shadow-float">
            {sidebarInner(() => setMenuOpen(false))}
          </div>
        </div>
      ) : null}

      <div className="lg:pl-[15.5rem]">
        <header className="sticky top-0 z-30 border-b border-line bg-canvas/90 backdrop-blur-md">
          <DemoBanner />
          <div className="container-page flex h-13 items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => setMenuOpen(true)}
                aria-label="Open navigation"
                aria-expanded={menuOpen}
                className="grid size-9 place-items-center rounded-lg border border-line bg-panel-soft text-ink-soft lg:hidden"
              >
                <Menu className="size-4" aria-hidden="true" />
              </button>
              <span className="hidden text-xs text-ink-faint lg:block">
                {isTeacher ? "Teacher workspace" : "Student workspace"}
                <span className="mx-2 text-line-strong">/</span>
                <span className="text-ink-soft">
                  {isTeacher ? "Class analytics" : "Hypothesis-driven science"}
                </span>
              </span>
              <BrandMark className="lg:hidden" />
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
            </div>
          </div>
        </header>

        <main id="main-content" className="container-page py-6 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
