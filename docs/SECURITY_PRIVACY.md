# Security, Privacy and Student Safety

The platform is intended for school-age learners. Build privacy and safety into the MVP.

- Collect only the minimum data needed for accounts, learning progress and classroom assignments.
- Use pseudonymous display names in leaderboards and classroom views.
- Do not collect phone numbers, home addresses, precise location, personal email or birth date unless a separately reviewed requirement makes it essential.
- Do not include inventor personal data from the disclosure in source code, seeds, screenshots or demo accounts.
- Enforce role and class boundaries with Supabase RLS and server-side authorization.
- Store secrets only in server environment variables.
- Validate and rate-limit authentication, join-code and submission endpoints.
- Avoid public student profiles, direct messaging and user-generated public content in the MVP.
- Provide teacher-controlled assignment and visibility.
- Use HTTPS in deployment and review data retention/deletion requirements before a real pilot.
- Add a clear privacy notice and guardian/school consent workflow before onboarding real minors.
- Do not describe legal compliance as guaranteed; obtain institutional/legal review for the actual deployment jurisdiction.

## Current status — 2026-12-03
- [x] Synthetic demo users and data only; no inventor personal data in code, seeds or docs.
- [x] `.env.example` contains placeholders only; no secrets are present in client code.
- [x] Private student/teacher/lab/results/API routes are excluded from the service-worker cache.
- [x] Demo login display name, Supabase environment config, auth mode signals and auth form input are validated with Zod.
- [x] Supabase RLS, column-level write grants and append-only XP ledger schema are implemented.
- [x] Authorization roles come only from server-controlled `app_metadata` and the persisted `profiles` row. User-editable `user_metadata.role` is ignored; the signup trigger creates students unless an administrator sets `app_metadata.role`.
- [x] Browser code uses only the Supabase publishable key; no service-role secret is shipped to the client.
- [x] Supabase Auth screens and session-aware routing are implemented. `/auth/confirm` exchanges PKCE codes or token hashes server-side and restricts `next` redirects to same-origin paths.
- [x] Responses carrying refreshed auth cookies set private no-store cache headers so a CDN cannot serve one learner's session to another.
- [x] Demo mode takes precedence and remains the default unless `NEXT_PUBLIC_DEMO_MODE=false` is set with valid Supabase env. No query-string or client-side toggle can bypass Supabase redirects.
- [x] Deployed test environment uses HTTPS on a dedicated Vercel project with Vercel Authentication enabled; no other Vercel projects were touched.
- [x] Server-authoritative reward grant: `POST /api/rewards/grant` requires a verified JWT (`getClaims()`), validates a strict `{ attempt_id: UUID }` body with Zod, and calls the `SECURITY DEFINER` `grant_attempt_rewards` RPC as the user (no service-role key). The RPC derives identity from `auth.uid()`, requires attempt ownership, a completed attempt, a published + reviewed mission and a stored evaluation, and accepts no client-supplied XP, score or user ID. Grants are idempotent via the `xp_ledger` attempt unique index; responses use `Cache-Control: private, no-store` and return safe error bodies with no database details.
- [ ] Supabase email templates and the redirect URL allowlist must be configured in the Supabase dashboard before confirmation/recovery emails work in production.
- [ ] Auth/persistence cutover is not complete; endpoint rate limiting, class-join RPC, privacy notice, guardian/school consent workflow and formal HTTPS deployment review are not implemented yet.
- [ ] Automated RLS/authorization tests, endpoint rate limiting, full UI persistence cutover and a formal security review are still pending (the reward grant RPC and route are implemented and verified manually).
