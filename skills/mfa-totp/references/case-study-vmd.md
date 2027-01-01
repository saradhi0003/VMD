# Case study: MFA / approval auth in Vayumukhi Dairy

The pattern as built in this Next.js + Capacitor app on Supabase. File references
are to this repository. The auth flow is middleware plus server guards, each
backed by a database-enforced twin.

## The gate cascade

**Gate 0 — session.** Middleware (`apps/web/src/middleware.ts`) refreshes the
Supabase session cookie. Unauthenticated visitors to `/owner/*` or `/worker/*`
redirect to the matching login page.

**Gate 1 — MFA / AAL2 step-up.** When `MFA_ENFORCED=true`, middleware reads
`mfa.getAuthenticatorAssuranceLevel()`. No verified factor → `/mfa/enroll`.
Verified factor but `aal1` → `/mfa`. The real upgrade happens server-side in
`challengeAndVerify`; the UI only routes.

**Gate 2 — approval.** `profiles.status` of `pending` or `disabled` redirects to
`/pending`. The twin is `is_approved()` inside every data RLS policy
(`supabase/migrations/20260727000005_approval_gate.sql`). Pre-migration
databases that lack `status` degrade to role-only so the app still boots.

**Gate 3 — role.** `/owner/*` requires `profiles.role = 'owner'`. Workers land
on `/worker`.

Ordering is deliberate: session, then MFA, then approval, then role. A logout
collapses the cascade back to login.

## First factor

Owners sign in with email + password (magic link and Google are optional).
Workers sign in with name + PIN; the app maps the name to a synthetic email
(`workerEmail()` in `apps/web/src/lib/auth.ts`) and uses the password grant.

## Server-side twins

Service-role callers (Inngest jobs, webhooks, `recordAudit`, team admin
actions) bypass RLS. `apps/web/src/lib/guard.ts` re-verifies the bearer JWT
and re-checks approval before privileged work.

## Approval gate SQL

See `references/approval-gate.md` and migration `0005`. New self-signups land
`pending`. Owner-provisioned accounts carry `farm_id` in metadata and start
`active`. Every farm table policy is `farm_id = current_farm_id() AND is_approved()`.

## The lesson to carry over

Nothing here trusts the client. Each UI gate is a convenience over a
database-enforced rule — AAL on the session, `is_approved()` in every policy,
JWT verification + approval re-check on service-role paths.
