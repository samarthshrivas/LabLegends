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
- Zod validates demo login display names, Supabase environment config, auth mode signals and auth form input; mission definitions are typed but not runtime-validated yet.
- Supabase foundation is implemented: initial Postgres schema, RLS policies, column-level write grants, seeded mission/badge catalog, generated TypeScript types, browser/server clients, `src/proxy.ts` session refresh and env template.
- Supabase Auth mode is implemented with demo-mode precedence. Demo remains the default when `NEXT_PUBLIC_DEMO_MODE` is not `false` or Supabase env is absent/invalid. Set `NEXT_PUBLIC_DEMO_MODE=true` to return to demo; there is no runtime auth-mode toggle.
- Auth routes are implemented: `/login` (Supabase sign-in when configured), `/sign-up`, `/recover`, `/auth/confirm` (PKCE/token-hash confirmation) and `/auth/auth-code-error`.
- `SessionProvider` shares browser-side session state across demo and Supabase modes. `src/proxy.ts` / `src/lib/supabase/proxy.ts` call `getClaims()`, copy refreshed auth cookies and set private no-store cache headers. Unauthenticated protected routes redirect to `/login`; authenticated users are redirected away from `/login` to their role workspace.
- Authorization roles are read only from server-controlled `app_metadata` and the persisted `profiles` row. A hardening migration makes the signup trigger ignore user-editable `user_metadata.role`, and teacher routes redirect students to `/student`.
- Demo sign-in/sign-out are unchanged; Supabase sign-out is wired through `SessionProvider`.
- Server-authoritative reward grant implemented: migration `20261129150000_grant_attempt_rewards.sql` (applied to the linked project as version `20261129150138`) adds a `SECURITY DEFINER` `public.grant_attempt_rewards(p_attempt_id uuid)` RPC with `search_path = public, pg_temp`. It derives identity from `auth.uid()`, requires attempt ownership, a completed attempt, a published + reviewed mission and a stored evaluation, recomputes XP deterministically and is idempotent via the `xp_ledger` attempt unique index. It returns `{ xp, badges, alreadyGranted }` and never accepts client-supplied XP, score or user ID. `evaluations.total` and `mastery_threshold` were widened to `numeric(5,2)`.
- Authenticated `POST /api/rewards/grant` added in `src/app/api/rewards/grant/route.ts` with pure helpers in `src/lib/rewards/grant-response.ts`: strict Zod `{ attempt_id: UUID }`, 400/401/403/404/409/422/500 mapping, private no-store responses, safe error bodies and no service-role key. The grant button is not yet wired into the lab UI, which still persists demo state in `localStorage`.
- Verification run on 2026-11-30: `npm run lint` clean, `npm run typecheck` clean, `npm run test` 20 files / 163 tests passing, `npm run verify` clean, and `npm run build` successful with 17 routes.
- UI/UX overhaul & verification run on 2026-12-03 (demo mode; Supabase auth/database logic untouched): `npm run lint` clean, `npm run typecheck` clean, `npm run test` 22 files / 191 tests passing, `npm run verify` clean, and `npm run build` successful with 17 static pages generated and `/api/rewards/grant` rendered dynamically. Live Chrome DevTools inspection passed across Desktop (`1440×900`, Dark Carbon Slate & Light Lab Paper), Mobile (`390×844`), marketing/auth/dashboards, and all 12 `/lab/*` stages with zero console errors/warnings and zero horizontal overflow.
- Deployed test environment: `https://lablegends-opencode.vercel.app` (new Vercel project, Next.js preset, Vercel Authentication enabled). Demo-mode production smoke checks returned HTTP 200 for 14 routes: `/`, `/login`, `/sign-up`, `/recover`, `/auth/auth-code-error`, `/student`, `/teacher`, `/missions`, `/tutorial`, `/offline`, `/manifest.webmanifest`, `/sw.js`, `/missions/satellite-went-dark` and `/lab/satellite-went-dark`. An unauthenticated `POST /api/rewards/grant` returned 401 with a safe error body.
- Supabase-mode redirect smoke test: unauthenticated `/teacher` and `/student` returned 307 to `/login?next=…`; `/login` returned 200. The proxy is at `src/proxy.ts` so Next.js discovers it in this `src/` project.
- Production server smoke test covered 34 routes including all 12 `/missions/<id>` and `/lab/<id>` routes; all returned HTTP 200 from `next start`.

## Decisions
- Browser-first PWA direction retained; 2D-first MVP with SVG apparatus and charts, no 3D dependency added yet. The service worker registers only in production builds to avoid stale caches during development.
- Science models and evaluation remain deterministic, testable and separate from UI components.
- Started with the Physics vertical slice, then expanded to 4 missions per subject (12 total) using the same lab shell.
- All four Biology models (`photosynthesis`, `osmosis`, `heart-circulation`, `mendelian-genetics`) are explicitly labelled conceptual/educational and gated as `pending-subject-review`; they must not be used for assessed scoring until reviewed.
- Synthetic demo data only; Supabase schema/RLS, Auth screens and the server-authoritative reward grant (`grant_attempt_rewards` + `POST /api/rewards/grant`) are implemented, but the UI persistence cutover, a server-side evaluator that writes `evaluations` rows, class-join RPCs, email template configuration and automated RLS tests remain future work.
- Hints never reduce XP; retries are always allowed; no speed bonus exists anywhere in the reward logic.
- Navigation is path-aware in the demo shell. In Supabase mode, `src/lib/auth/routes.ts` drives session-aware redirects for protected routes and role-aware post-sign-in landing pages.

## Known gaps
- Supabase tables/RLS/seed, Auth screens and the server-authoritative XP grant (`grant_attempt_rewards` + `POST /api/rewards/grant`) exist, but a server-side evaluator that writes `evaluations` rows, the class-join RPC and the UI persistence cutover are not wired yet.
- Supabase email templates and the redirect URL allowlist must be configured in the Supabase dashboard before confirmation/recovery emails work outside local testing.
- No runtime Zod validation for mission definitions or experiment submissions; demo login, Supabase env config, auth forms and reward grant requests are validated.
- Session-aware route guards exist in Supabase mode; teacher assignment mutations and mission unlock/gating are not implemented yet.
- Automated RLS authorization tests, endpoint rate limiting and the full UI persistence cutover are still pending.
- No Playwright integration/E2E tests, formal accessibility audit, screen-reader pass or low-end device performance pass yet.
- Biology model still pending subject review; no pilot metrics are instrumented and no learning-outcome claims are made.

## Open decisions
- Supabase is the selected backend; Auth screens are in place, but confirm the persistence cutover plan, class-join flow and when to flip the default from demo mode.
- Confirm exact target grade bands for the first pilot.
- Obtain subject-expert review and references for each released simulation, especially the biology model.
- 3D/VR is planned as an opt-in renderer, not a replacement for 2D: Three.js + React Three Fiber + `@react-three/xr` behind capability checks, with WebXR headset controls later. Start with an Ohm's Law vertical slice; deterministic domain models remain the source of truth.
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
- Added the Supabase project foundation: initial schema/RLS migration, catalog seed, generated types, SSR clients/proxy, env template and config tests.
- Applied migrations to the linked Supabase project; verified seeded catalog, anonymous published-catalog reads and advisor state.
- Created a dedicated Vercel project `lablegends-opencode`, added public env vars only, set the Next.js framework preset after an initial `Other`-preset 404 deployment, redeployed successfully and smoke-tested production routes.
- Added Supabase Auth mode detection with demo-mode precedence and session-aware routing in `src/proxy.ts` / `src/lib/supabase/proxy.ts` using `getClaims()`, refreshed-cookie handling and private no-store cache headers.
- Added `/sign-up`, `/recover`, `/auth/confirm` and `/auth/auth-code-error`; `/login` now renders Supabase sign-in when configured and demo role selection otherwise.
- Added `SessionProvider` for shared demo/Supabase session state and Supabase sign-out; demo sign-in/sign-out are unchanged.
- Hardened role provisioning: roles now come from server-controlled `app_metadata`/profiles, the signup trigger ignores user-editable role metadata, and teacher routes redirect students to `/student`.
- Verified 2026-11-30: lint and typecheck clean, 20 test files / 163 tests passed, build generated 17 routes; demo-mode production smoke checks returned HTTP 200 for all listed routes.
- Added the server-authoritative reward grant: `grant_attempt_rewards` `SECURITY DEFINER` RPC (migration applied as `20261129150138`), authenticated `POST /api/rewards/grant` route with strict Zod validation and safe 400/401/403/404/409/422/500 error mapping, `numeric(5,2)` evaluation columns, and 28 new unit tests.
- Executed full UI/UX, OKLCH color-system (Carbon Slate dark & Lab Paper light), responsive layout, and 12-stage 2D SVG apparatus overhaul (2026-12-03): removed starfield/neon-blur styling, fixed `MiniBars`/`SliderField`/`LineChart`, fixed mobile `390px` teacher roster overflow, added tabbed lab Analysis deck & mobile `Notebook`/`Apparatus`/`Data` tabs, moved stage tips/steppers to an HTML toolbar, decoupled `NewtonsLawStage` controls from the moving trolley, calibrated Dilution/Photosynthesis/Genetics/Electrolysis/Cardiac stages, and redesigned `/` with an editorial layout, `SubjectArtwork` cards, and the 3-tab `HeroExhibit` (`Optics bench`, `Titration curve`, `Greenhouse signal`) — all verified via `npm run verify`, `npm run build`, and Chrome DevTools across Desktop (Dark/Light) and Mobile (`390×844`).
- Verified 2026-12-03: lint and typecheck clean, 22 test files / 191 tests passed, build generated 17 static pages plus a dynamic `/api/rewards/grant` route; demo-mode smoke checks returned HTTP 200 for 14 routes and unauthenticated grant returned 401.
