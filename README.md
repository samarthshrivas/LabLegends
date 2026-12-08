# LabLegends

LabLegends is a browser-first, gamified virtual science laboratory where students investigate mystery missions in Physics, Chemistry and Biology. Learners manipulate experiment variables, record predictions and evidence, and receive transparent, rule-based feedback on the quality of their scientific reasoning.

> **Early demo:** This repository contains a working MVP demo, not a validated educational intervention. LabLegends is not certified, scientifically validated, patent-approved, or proven to improve scores. The biology model is conceptual and pending subject review. All users and data are synthetic.

## Features

- **Twelve playable missions (4 Physics, 4 Chemistry, 4 Biology)**
  - Physics: *The Satellite That Went Dark* (Ohm's Law), *The Runaway Track Trolley* (Newton's Second Law), *The Parabolic Beacon* (Projectile Motion), *The Misaligned Periscope* (Reflection of Light)
  - Chemistry: *The Mystery of the Concentration* (Dilution), *The Equivalence Signal* (Acid-Base Titration), *The Sluggish Reactor* (Reaction Rate), *The Copper Plating Cell* (Electrolysis)
  - Biology (`pending-subject-review`): *The Greenhouse Signal* (Photosynthesis), *The Wilting Leaf Cells* (Osmosis), *The Double Circulation Loop* (Heart & Blood Circulation), *The Mystery Pea Cross* (Mendelian Genetics)
- **Reasoning-first learning loop**
  - Observe → Question → Hypothesize → Experiment → Analyze → Reward → Observe
  - Prediction and justification are captured before the decisive run
  - Run history, evidence comparison, hint ladders and unlimited retries
- **Deterministic evaluation**
  - Pure TypeScript rubric with criterion-level scores and constructive feedback
  - XP and badges reward reasoning, evidence use and persistence
  - No speed bonus; hints and retries never reduce XP
- **Accessible 2D lab**
  - Interactive SVG apparatus with keyboard-operable hotspots and sliders
  - Reduced-motion-aware animations and visible focus styles
  - WebGL capability detection with an honest 2D fallback chip; no 3D dependency is loaded
- **Student and teacher demo flows**
  - Student home, mission catalogue, briefing, lab, results and progress
  - Teacher workspace, class detail, misconception analytics and CSV report export
- **PWA foundations**
  - Web manifest, generated 192/512 icons, offline page and offline indicator
  - Production-only service worker with a strict public-cache allowlist
  - Private student, teacher, lab, results and API routes are never cached
- **First-timer tutorial**
  - Guided six-step introduction at `/tutorial`
  - One-time banner on the student home and a small interactive Ohm's Law practice run
- **Local demo persistence**
  - Attempts, XP and badges persist in `localStorage` under `lablegends.demo.v1`
  - No backend credentials, real accounts or personal student data are required for demo mode
- **Supabase foundation and Auth**
  - Postgres schema, RLS policies, column-level write grants and seeded catalog in the linked project
  - Generated TypeScript database types, browser/server clients and Next.js `src/proxy.ts` session refresh
   - Supabase Auth screens at `/login`, `/sign-up`, `/recover`, `/auth/confirm` and `/auth/auth-code-error`
   - Session-aware redirects for protected routes; demo mode remains the default unless `NEXT_PUBLIC_DEMO_MODE=false` is set with valid Supabase env
   - Server-authoritative rewards: an authenticated `POST /api/rewards/grant` route calls the hardened `grant_attempt_rewards` RPC, which recomputes XP from stored data, grants it once per attempt and accepts no client-supplied XP, score or user ID

## Current status

| Area | Status |
|---|---|
| Playable student and teacher demo | Implemented |
| Twelve deterministic experiment models (4 per subject) | Implemented and unit-tested |
| Rule-based rubric, XP and badges | Implemented in pure domain modules |
| PWA manifest, icons, offline page and safe cache policy | Implemented |
| First-timer tutorial and interactive 2D stage | Implemented |
| Supabase Postgres schema, RLS and catalog seed | Implemented foundation |
| Supabase Auth and session-aware routing | Implemented; demo mode remains default |
| Supabase email templates and redirect URL allowlist | Must be configured before production auth |
| Server-authoritative reward grant | Idempotent `grant_attempt_rewards` RPC + authenticated `POST /api/rewards/grant` implemented; UI persistence cutover and server-side evaluator still pending |
| Runtime Zod validation for mission definitions | Mission definitions not runtime-validated; demo login, Supabase env, auth forms and reward grant requests are validated |
| Playwright E2E and formal accessibility audit | Not implemented |
| Subject-expert review and pilot instrumentation | Not implemented |

See [`docs/STATUS.md`](docs/STATUS.md) for the detailed verified checklist and [`docs/ROADMAP.md`](docs/ROADMAP.md) for remaining work.

## Installation

Prerequisites:

- Node.js 20.9+ (validated on `v22.13.0`)
- npm 10+ (validated on `10.9.2`)

```bash
git clone https://github.com/samarthshrivas/LabLegends.git
cd LabLegends
npm install
```

The app runs fully in demo mode with no environment variables. To configure optional values, copy the template and edit it locally:

```bash
cp .env.example .env.local
```

`.env.example` contains placeholders only. Never commit real credentials.

## Quick start

```bash
npm run dev
```

Open <http://localhost:3000>.

A typical first run:

1. Choose **Enter demo mode** on the landing page.
2. Select the student flow and open `/tutorial` if prompted.
3. Browse `/missions`, open a mission briefing and start the lab.
4. Submit a prediction, adjust variables, run the simulation and compare evidence.
5. Review criterion-level feedback, XP and badges on the results page.
6. Check `/progress` for history, or switch to the teacher demo from the role selector.

The service worker registers only in production builds. To test PWA/offline behaviour locally:

```bash
npm run build
npm start
```

## Authentication modes

Demo mode is the default and needs no environment variables. To exercise Supabase Auth locally:

```bash
# .env.local
NEXT_PUBLIC_DEMO_MODE=false
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_your_key
```

Then visit `/login`, `/sign-up` or `/recover`. Set `NEXT_PUBLIC_DEMO_MODE=true` (or remove the Supabase env) to return to demo mode; there is no runtime auth-mode toggle.

Demo mode wins when `NEXT_PUBLIC_DEMO_MODE` is not `false` (including unset) or the Supabase variables are missing or invalid. Supabase confirmation and recovery emails require the project's email templates and redirect URL allowlist to be configured in the Supabase dashboard.

## Usage

### Available scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Create a production build |
| `npm run start` | Serve the production build |
| `npm run lint` | Run ESLint |
| `npm run typecheck` | Run TypeScript with `--noEmit` |
| `npm run test` | Run Vitest unit tests once |
| `npm run test:watch` | Run Vitest in watch mode |
| `npm run verify` | Run lint, typecheck and unit tests |

### Main routes

| Route | Purpose |
|---|---|
| `/` | Landing page and demo entry |
| `/login` | Demo role selection, or Supabase sign-in when configured |
| `/sign-up` | Supabase account creation (demo mode shows a notice) |
| `/recover` | Supabase password reset request and password update |
| `/auth/confirm` | PKCE/token-hash email confirmation endpoint |
| `/auth/auth-code-error` | Recovery page for expired or invalid auth links |
| `/tutorial` | First-timer guide and practice run |
| `/student` | Student home |
| `/missions` | Subject and mission catalogue |
| `/missions/[missionId]` | Mission briefing |
| `/lab/[missionId]` | Interactive experiment workspace |
| `/results/[attemptId]` | Reasoning feedback and evidence recap |
| `/progress` | Student XP, badges and attempt history |
| `/teacher` | Teacher class overview |
| `/teacher/class/[classId]` | Class roster and performance |
| `/teacher/reports` | CSV report export |
| `/offline` | Offline status and cached-content entry |

## Architecture

- **UI:** Next.js App Router, React 19, TypeScript and Tailwind CSS v4.
- **Domain logic:** Pure functions in `src/domain/**` for experiment models, rubric evaluation and rewards. React components consume state; they do not own scientific calculations.
- **Demo persistence:** `src/lib/demo-store.tsx` stores a typed demo shape in `localStorage`.
- **Supabase foundation and Auth:** `supabase/migrations/` defines the Postgres schema/RLS; `src/lib/supabase/` contains generated types, browser/server clients and session-refresh helpers. `src/lib/auth/` holds pure mode/route rules, profile hydration and `SessionProvider`.
- **Session-aware routing:** `src/proxy.ts` delegates to `src/lib/supabase/proxy.ts`, which verifies claims with `getClaims()`, refreshes cookies and redirects unauthenticated protected routes to `/login`.
- **Validation:** Zod validates the demo login display name, Supabase environment config, auth mode signals and auth form input. Mission definitions are currently typed, not runtime-validated.
- **Rendering:** Accessible SVG is the default 2D renderer. Phaser and Three.js are future options, not current dependencies.
- **PWA:** `public/sw.js` caches only explicitly public shell/content paths. Private routes are excluded from shared caches.

```text
src/
  app/                 App Router pages and route groups
  components/          Layout, lab, mission, chart and PWA components
  data/                Mission catalogue and synthetic demo data
  domain/              Pure experiment, evaluation and reward modules
  lib/                 Demo store, auth, Supabase, cache policy and capability helpers
  types/               Shared domain types
docs/                  Product, architecture, test and science notes
public/                Icons and service worker
tests/unit/            Vitest unit tests
```

## Documentation

- [`docs/PRODUCT_SPEC.md`](docs/PRODUCT_SPEC.md) — product vision, audience, journey and MVP scope
- [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) — architecture rules and current implementation notes
- [`docs/EXPERIMENTS.md`](docs/EXPERIMENTS.md) — model assumptions, units, ranges and limitations
- [`docs/MISSIONS.md`](docs/MISSIONS.md) — starter mission content and release gates
- [`docs/REASONING_AND_REWARDS.md`](docs/REASONING_AND_REWARDS.md) — rubric and reward design
- [`docs/UX_AND_DESIGN.md`](docs/UX_AND_DESIGN.md) — visual and accessibility direction
- [`docs/TEST_PLAN.md`](docs/TEST_PLAN.md) — unit, integration, E2E and quality gates
- [`docs/SECURITY_PRIVACY.md`](docs/SECURITY_PRIVACY.md) — student safety and privacy constraints
- [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) — implemented Supabase schema, RLS and current persistence status
- [`docs/SOURCE_MAPPING.md`](docs/SOURCE_MAPPING.md) — mapping to the invention disclosure and interpretation notes
- [`docs/STATUS.md`](docs/STATUS.md) — current verified state
- [`docs/ROADMAP.md`](docs/ROADMAP.md) — implemented and pending work

## Verification

Last verified 2026-12-03:

```text
npm run lint        clean
npm run typecheck   clean
npm run test        22 files, 191 tests passed
npm run verify      clean
npm run build       successful; 17 static pages generated; /api/rewards/grant dynamic
```

Demo-mode production smoke tests returned HTTP 200 for 14 routes: `/`, `/login`, `/sign-up`, `/recover`, `/auth/auth-code-error`, `/student`, `/teacher`, `/missions`, `/tutorial`, `/offline`, `/manifest.webmanifest`, `/sw.js`, `/missions/satellite-went-dark` and `/lab/satellite-went-dark`. An unauthenticated `POST /api/rewards/grant` returned 401 with a safe error body. A Supabase-mode redirect smoke test returned 307 from `/teacher` and `/student` to `/login?next=…`; `/login` returned 200. The reward-grant migration was applied to the linked project as version `20261129150138`; the seeded catalog has 3 missions and 5 badges. The deployed test environment is available at `https://lablegends-opencode.vercel.app` with Vercel Authentication enabled. Supabase email templates and the redirect URL allowlist still need configuration; the UI persistence cutover and server-side evaluator are not complete. Browser install prompt, Playwright E2E, formal accessibility audit and low-end device performance pass are not yet verified.

## Security and privacy

- Demo users, classes and attempts are synthetic; no real student information is used.
- No inventor personal or contact details are included in code, seeds or documentation.
- Secrets are not placed in client code; `.env.example` contains placeholders only. Only the Supabase publishable key is intended for browser use.
- Supabase RLS and column-level write grants are enabled on the implemented schema. Auth screens and session-aware routing are implemented. Server-side reward grants are implemented through the authenticated `grant_attempt_rewards` RPC (`POST /api/rewards/grant`), but Supabase email templates and the redirect URL allowlist must be configured and the UI persistence cutover remains pending.
- Authorization roles come from server-controlled `app_metadata` and persisted profiles; user-editable `user_metadata.role` is ignored and students are redirected away from teacher routes.
- Private routes are excluded from the service-worker cache. Responses carrying refreshed auth cookies use private no-store cache headers.
- Real student use would require a completed persistence/authorization cutover, automated RLS tests, rate limiting, privacy notice, guardian/school consent and institutional review. This demo does not claim legal compliance.

## Contributing

Contributions are welcome. Before opening a pull request:

1. Read [`AGENTS.md`](AGENTS.md) and the relevant files in `docs/`.
2. Keep domain logic outside React components.
3. Preserve deterministic scoring and student-safety constraints.
4. Run `npm run verify` and `npm run build`.
5. Update `docs/STATUS.md` and `docs/ROADMAP.md` when implementation changes.

Please open an issue for larger changes or scope decisions, especially anything involving scientific models, scoring, student data or backend authorization.

## API reference

Demo mode still runs entirely client-side. One authenticated server endpoint is implemented for Supabase mode.

### POST /api/rewards/grant

Grant the server-computed XP and badges for a completed attempt the caller owns. XP, badges and identity are derived server-side; the body carries only the attempt id.

**Request:**
```json
{ "attempt_id": "11111111-1111-4111-8111-111111111111" }
```

**Response (200):**
```json
{ "data": { "xp": 134, "badges": ["mission-solver"], "alreadyGranted": false } }
```

**Errors:** `400` invalid body, `401` unauthenticated, `403` caller does not own the attempt, `404` attempt/evaluation not found, `409` concurrent grant, `422` attempt not eligible, `500` unexpected. Success and error responses use `Cache-Control: private, no-store` and never echo database details.

## License

Proprietary — all rights reserved. See [`LICENSE`](LICENSE).

No permission is granted to copy, modify, distribute, sublicense, or reuse this repository or its contents without written permission from the copyright holder. Viewing or cloning the public repository does not grant a license.
