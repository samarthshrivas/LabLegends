# Implementation Roadmap

> Legend: `[x]` implemented and verified in the current demo build; `[ ]` not implemented or not yet verified. Notes explain partial work.

## Phase 0 — Repository inspection and foundation
- [x] Inspect existing repository and report current stack/state.
- [x] Create or adapt Next.js + TypeScript app.
- [x] Add lint, typecheck, test scripts and `.env.example`.
- [x] Establish design tokens, responsive layout and route structure.
- [x] Add demo mode using synthetic data.

**Exit:** app runs locally; quality scripts work; no secrets committed. ✅ Verified 2026-11-27.

## Phase 1 — Student shell and mission catalogue
- [x] Student home and subject/mission catalogue.
- [x] Mission briefing page.
- [x] Typed mission definitions.
- [ ] Runtime schema validation of mission definitions (Zod or equivalent).
- [x] Responsive navigation and loading/empty/error states.

**Exit:** learner can discover and open a mission. ✅

## Phase 2 — Playable Physics vertical slice
- [x] Pure Ohm's Law model with tests.
- [x] Interactive circuit UI with voltage/resistance controls.
- [x] Prediction and justification captured before run.
- [x] Observation history and evidence comparison.
- [x] Rule-based rubric evaluator and criterion feedback.
- [x] Retry/hints and in-app mission progression.
- [ ] Pure mission-state module with transition tests.
- [x] XP calculation and badge awards in demo store.
- [x] Immutable server-side XP ledger and idempotent reward grant (`grant_attempt_rewards` RPC + authenticated `POST /api/rewards/grant`; full UI persistence cutover still pending).
- [ ] Mission unlock/gating to the next mission.

**Exit:** a student can complete the entire Physics mission and see persisted results (or clearly labelled demo persistence). ✅ Demo persistence via `localStorage`.

## Phase 3 — Chemistry and Biology (and 12-Experiment Expansion)
- [x] Dilution simulation and tests.
- [x] Photosynthesis conceptual model, subject review gate and tests.
- [x] Nine additional interactive 2D simulations and tests across Physics (Newton's 2nd Law, Projectile Motion, Reflection), Chemistry (Titration, Reaction Rate, Electrolysis) and Biology (Osmosis, Heart Circulation, Mendelian Genetics).
- [x] Add all twelve story missions to `src/data/missions.ts` with interactive SVG stages and charts.
- [x] Ensure each subject has distinct visual identity but consistent controls.

**Exit:** four complete missions in each subject (12 total). ✅ All four Biology missions remain explicitly pending subject review.

## Phase 4 — Progress and teacher dashboard
- [x] Student progress, XP, badges and mission history.
- [x] Teacher class overview and assignment preview (demo read-only views).
- [ ] Teacher assignment mutations.
- [x] Completion and misconception analytics.
- [x] CSV report export.
- [ ] Role-based access and RLS tests (policies and session-aware route guards implemented; automated RLS tests pending).

**Exit:** teacher can assign a mission and inspect only authorized class analytics. ⚠️ Demo analytics complete; assignment mutations and automated RLS tests still require backend work.

## Phase 5 — Persistence, PWA and resilience
- [x] Supabase project linked; initial schema, RLS, seed and generated TypeScript types added.
- [x] Supabase Auth screens and session-aware routing (demo mode remains default; Supabase email templates and redirect URL allowlist still require configuration).
- [x] RLS policies, column-level write grants and append-only XP ledger schema.
- [x] Server-side reward calculation and idempotent grant RPC (authenticated `POST /api/rewards/grant`; full UI persistence cutover and server-side evaluator still pending).
- [x] PWA manifest, icons and app-shell offline support (production service worker, strict public cache allowlist; browser install prompt not yet verified).
- [x] Offline indicator and cached-content page.
- [ ] Background sync/retry queue for authenticated actions.
- [x] WebGL capability detection and 2D fallback status chip.
- [ ] Runtime input validation with Zod or equivalent (demo login, Supabase env, auth mode, auth forms and reward grant requests validated; mission definitions pending).

**Exit:** deployed test environment with documented setup and security review checklist.

## Phase 6 — Polish and pilot readiness
- [x] First-timer tutorial with guided entry points and interactive practice run.
- [x] Interactive hotspots and richer reduced-motion-aware animations in the experiment stage.
- [ ] Accessibility audit and fixes.
- [ ] Low-end device performance pass.
- [ ] Optional 3D/VR renderer vertical slice (Three.js + React Three Fiber + @react-three/xr behind capability checks; WebXR headset controls later; 2D fallback remains default).
- [ ] Content review by Physics, Chemistry and Biology subject experts.
- [ ] Instrument pilot metrics and pre/post assessment workflow.
- [ ] Privacy notice, consent and institutional review before real student use.

**Exit:** pilot-ready build; no claims of measured impact until data exists.

## Working status
Update `STATUS.md` after each implementation session. Do not mark a phase complete until its exit criteria are verified.

## Verification record — 2026-12-03
- UI/UX, color-system (Carbon Slate dark & Daylight Lab Paper light OKLCH tokens), layout, and 12-stage 2D SVG upgrade executed (demo mode; `src/domain/**` and Supabase logic preserved).
- `npm run lint` — clean.
- `npm run typecheck` — clean.
- `npm run test` — 22 files, 191 tests passed (28 new tests in `tests/unit/grant-response.test.ts` and `tests/unit/grant-route.test.ts`).
- `npm run verify` — clean.
- `npm run build` — successful; 17 static pages generated; `/api/rewards/grant` is dynamic.
- Live Chrome DevTools verification — PASS across Desktop (`1440×900`, Dark & Light modes), Mobile (`390×844`), `/`, `/login`, `/student`, `/missions`, `/progress`, `/results/*`, `/tutorial`, `/teacher`, `/teacher/class/class-9b`, `/teacher/reports`, and all 12 `/lab/*` stages (including the redesigned editorial `/` Hero Exhibit + `Optics bench`, `Titration curve`, `Greenhouse signal`, and the `/lab/copper-electroplating-cell` ion-lane fix) with zero console errors/warnings and zero horizontal overflow.
- Production smoke test — 14 demo-mode routes returned HTTP 200: `/`, `/login`, `/sign-up`, `/recover`, `/auth/auth-code-error`, `/student`, `/teacher`, `/missions`, `/tutorial`, `/offline`, `/manifest.webmanifest`, `/sw.js`, `/missions/satellite-went-dark`, `/lab/satellite-went-dark`.
- Supabase — `grant_attempt_rewards` migration applied to the linked project as version `20261129150138`; `evaluations.total` and `mastery_threshold` widened to `numeric(5,2)`; unauthenticated `POST /api/rewards/grant` returned 401 with a safe error body.
- Remaining — UI persistence cutover, a server-side evaluator writing `evaluations` rows, class-join RPC, rate limiting, automated RLS tests and trial/pilot validation are still pending; Biology remains pending subject review.

## Verification record — 2026-11-30
- `npm run lint` — clean.
- `npm run typecheck` — clean.
- `npm run test` — 20 files, 163 tests passed.
- `npm run verify` — clean.
- `npm run build` — successful; 17 routes generated, including `/tutorial`, `/offline`, `/manifest.webmanifest` and `/icon.svg`.
- Dev server smoke test — `/`, `/tutorial`, `/offline`, `/manifest.webmanifest`, `/sw.js`, `/missions`, `/student`, `/lab/satellite-went-dark` all returned HTTP 200; earlier smoke test covered login, briefing, results, progress and teacher routes.
- Production server smoke test — 34 routes including `/`, `/login`, `/student`, `/missions`, `/tutorial`, `/progress`, `/teacher`, `/teacher/reports`, `/offline`, `/manifest.webmanifest`, and all 12 `/missions/<id>` and `/lab/<id>` routes returned HTTP 200.
- Supabase — linked project migrations applied; 3 missions and 5 badges seeded; anonymous reads of published catalog verified; advisors show only intentional authenticated `SECURITY DEFINER` helpers and unused-index info for the new schema.
- Vercel — new project `lablegends-opencode` deployed to `https://lablegends-opencode.vercel.app` with the Next.js preset; production smoke checks returned HTTP 200 for all primary routes. Deployment Protection (Vercel Authentication) is enabled.
- Documentation audit — all Markdown files reviewed; checkboxes reconciled with implemented code and status notes added to planning docs.

## Verification record — 2026-11-28
- `npm run lint` — clean.
- `npm run typecheck` — clean.
- `npm run test` — 10 files, 123 tests passed.
- `npm run build` — successful; 17 routes generated.
- Demo-mode production smoke test — HTTP 200 for `/`, `/login`, `/sign-up`, `/recover`, `/auth/auth-code-error`, `/student`, `/teacher`, `/missions`, `/tutorial`, `/offline`, `/manifest.webmanifest` and `/sw.js`.
- Supabase-mode redirect smoke test — unauthenticated `/teacher` and `/student` returned 307 to `/login?next=…`; `/login` returned 200. Proxy lives at `src/proxy.ts` so Next.js discovers it in this `src/` project.
- Supabase Auth — mode detection defaults to demo; `/login`, `/sign-up`, `/recover`, `/auth/confirm` and `/auth/auth-code-error` implemented; session-aware redirects use `getClaims()` with refreshed-cookie and no-store cache handling.
- Role hardening — roles come from server-controlled `app_metadata`/profiles; user-editable role metadata is ignored, signup defaults to student, and students are redirected away from teacher routes.
- Remaining — Supabase email templates and redirect URL allowlist must be configured; Auth/persistence cutover is incomplete; RLS automated tests, endpoint rate limiting and server-side reward grants are still pending.
