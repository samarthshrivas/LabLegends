# Project Status

## Current state
- Next.js 16 App Router + TypeScript + Tailwind v4 application scaffolded and implemented in the repository root.
- Full UI-first demo is playable: landing, demo login, student home, mission catalogue, mission briefing, lab workspace, results feedback, student progress, teacher workspace, class detail and reports.
- Twelve deterministic experiment models are implemented and unit-tested (4 Physics, 4 Chemistry, 4 Biology):
  - Physics: Ohm's Law, Newton's Second Law, Projectile Motion, Reflection of Light.
  - Chemistry: Dilution, Acid-Base Titration, Reaction Rate (conceptual), Electrolysis.
  - Biology (`pending-subject-review`): Photosynthesis, Osmosis, Heart & Blood Circulation, Mendelian Genetics.
- Rule-based rubric evaluation, XP and badge logic live in pure domain modules outside React.
- Demo state persists to `localStorage` with synthetic users and data; no real student information is used.
- PWA manifest, generated 192/512 icons, production-only service worker with a strict public-cache allowlist, offline page and offline indicator added. Private student/teacher/lab/results/API routes are never cached. Browser install prompt not yet verified.
- First-timer tutorial added at `/tutorial`, with a one-time banner on student home, sidebar and landing-page entry points, and a small interactive Ohm's Law practice run.
- Experiment stage renders interactive, reduced-motion-aware 2D SVG apparatus and charts for all 12 experiments, including clickable `+` hotspots, multi-run comparison markers, and interactive inspectors/presets where relevant.
- WebGL capability detection added with an honest 2D fallback chip; 2D remains the default rendering path.
- Zod is used for demo login display-name validation; mission definitions are typed but not runtime-validated yet.
- Verification run on 2026-11-30: `npm run lint` clean, `npm run typecheck` clean, `npm run test` 16 files / 68 tests passing, `npm run build` successful with 16 routes, and 34 probed routes (including all 12 `/missions/<id>` and `/lab/<id>` routes) returned HTTP 200 from `next start`.

## Decisions
- Browser-first PWA direction retained; 2D-first MVP with SVG apparatus and charts, no 3D dependency added yet. The service worker registers only in production builds to avoid stale caches during development.
- Science models and evaluation remain deterministic, testable and separate from UI components.
- Started with the Physics vertical slice, then expanded to 4 missions per subject (12 total) using the same lab shell.
- All four Biology models (`photosynthesis`, `osmosis`, `heart-circulation`, `mendelian-genetics`) are explicitly labelled conceptual/educational and gated as `pending-subject-review`.
- Synthetic demo data only; Supabase/Postgres, RLS and server-side reward calculation remain future work.
- Hints never reduce XP; retries are always allowed; no speed bonus exists anywhere in the reward logic.
- Navigation is path-aware in the demo shell; role-aware route guards and server authorization are not implemented yet.

## Known gaps
- No Supabase Auth/Postgres/RLS, server-side scoring, immutable XP ledger or idempotent reward grant yet.
- No runtime Zod validation for mission definitions or experiment submissions; only the demo login name is validated.
- No route guards, teacher assignment mutations or mission unlock/gating yet.
- No Playwright integration/E2E tests, formal accessibility audit, screen-reader pass or low-end device performance pass yet.
- Biology model still pending subject review; no pilot metrics are instrumented and no learning-outcome claims are made.

## Open decisions
- Confirm whether Supabase is the preferred backend or an existing backend must be retained.
- Confirm exact target grade bands for the first pilot.
- Obtain subject-expert review and references for each released simulation, especially the biology model.
- Decide whether 3D is necessary for any MVP mission after testing the 2D experience.
- Choose whether demo `localStorage` state should be migrated into authenticated accounts when backend work starts.

## Session log
- Initial project brief and implementation documentation created.
- Repository inspected; Next.js 16 + TypeScript + Tailwind v4 scaffold copied into root without overwriting existing docs.
- Design system, route group shells, demo store and domain layer implemented.
- Student flow, lab workspace, results, progress and teacher dashboards implemented.
- Unit tests added for all three models, rubric evaluation and rewards.
- Lint/typecheck issues fixed by removing setState-in-effect patterns in favour of event-driven state and `useSyncExternalStore`.
- Full verification suite passed; dev server left running at `http://localhost:3000`.
- Added PWA manifest/icons, safe service worker cache policy, offline page/indicator and cache-policy tests.
- Added first-timer tutorial, guided entry points and interactive practice run.
- Added interactive hotspots and richer reduced-motion-aware animations to all three experiment stages.
- Added WebGL capability detection with a 2D fallback status chip.
- Audited all Markdown files and reconciled checkboxes/status notes with the implemented code.
- Expanded LabLegends from 3 to 12 interactive 2D experiments (4 Physics, 4 Chemistry, 4 Biology) with pure domain models, interactive SVG stages, chart overlays, rubric coverage, unit tests and documentation updates.
