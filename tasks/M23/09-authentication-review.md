# M23.09 – Authentication Security Review

## Objective

Review the site’s authentication architecture and verify that no admin‑only or privileged functionality is accessible without authentication, and that no authentication bypass exists in API routes or client components.

## Context

PRD §132 lists “authentication” as something to test. The site currently has no authentication system: there is no login, no session, no admin area, and no user accounts. The decision between Clerk and Supabase Auth is pending (see DECISIONS.md: “Authentication (admin‑only): Clerk or Supabase Auth – decision pending”).

The site has no admin functionality exposed to visitors: all content is public (hero, resume, projects, chat, job fit analyzer, contact form). The only server‑side actions are API routes that accept visitor input, and they are protected by rate limiting and guardrails, not by authentication.

## Requirements

### 1. No admin routes exist without authentication

- No route in `app/api/` or `app/admin/` requires authentication but lacks it.
- No client component renders admin‑only UI without checking authentication.

### 2. No authentication bypass

- No API route accepts a bypass parameter (e.g., `?admin=true`, `?skipAuth=1`).
- No route trusts a client‑supplied header (`x-admin`, `x-user-id`) for authorization.

### 3. Authentication decision is documented

- The pending decision (Clerk vs Supabase Auth) is recorded in DECISIONS.md.
- If auth is not needed for the current scope (the site has no admin functionality), that decision is recorded.

## Scope

### In scope

- `app/api/` — all API routes (verify none require but lack authentication).
- `src/components/` — all components (verify none render admin UI without auth).
- `middleware.ts` or `middleware.js` — if it exists, verify it does not bypass auth.
- `DECISIONS.md` — the pending authentication decision.

### Out of scope

- Implementing authentication (Clerk or Supabase Auth) — that is a later milestone or a separate decision.
- Setting up a Sentry project or alerts (M20 covers this).

## Dependencies

- M22 — complete.
- DECISIONS.md — the open authentication decision.

## Files / Areas Expected To Change

- None expected (this is a review task); if an auth bypass is found, the fix is in the file that has it.
- `DECISIONS.md` — may be updated to record the authentication decision status.
- `scripts/measureAccessibility.mts` (created by M23.11; not changed here).

## Implementation Guidance

1. **Read every API route** and confirm none checks for or requires authentication (because none is implemented).
2. **Read every client component** and confirm none renders admin UI without an auth check.
3. **Check for middleware** (`middleware.ts` or `middleware.js`) and confirm it does not bypass auth.
4. **Search for `admin`, `auth`, `session`, `token`** in API routes and components to find any auth‑related code.
5. **Record the authentication decision** in DECISIONS.md if it changes (e.g., “no auth needed for current scope; admin functionality to be added in a later milestone”).
6. **Add a test** that asserts no route requires authentication but lacks it (this is a structural test: it reads the route files and checks for auth checks).

## Acceptance Criteria

- No API route requires authentication but lacks it.
- No client component renders admin UI without auth.
- No route accepts a client‑supplied bypass parameter.
- The authentication decision status is recorded in DECISIONS.md.
- A test verifies no auth bypass exists.
- The whole suite passes, lint is clean, typecheck is clean.

## Testing Requirements

- Automated: a test reads API routes and asserts no route requires but lacks authentication.
- Automated: a test asserts no route reads `x-admin`, `x-user-id`, or similar bypass headers.
- Automated: the whole suite passes.
- Manual: review each API route for auth logic.

## Security / Privacy Considerations

- No authentication credentials are tested or exposed.
- No real login flow is exercised.

## Performance / Accessibility Considerations

- None; this is a code review task.

## Definition of Done

- No authentication bypass exists in any route or component.
- The authentication decision status is documented.
- A test enforces this going forward.
- The whole suite, the lint, the typecheck and the build pass.

## Related Requirements

- PRD §132 — authentication
- DECISIONS.md — open authentication decision (Clerk vs Supabase Auth)