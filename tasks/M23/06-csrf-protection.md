# M23.06 – CSRF Protection

## Objective

Evaluate whether Cross‑Site Request Forgery (CSRF) protection is needed for the site’s state‑changing API routes, and implement it where applicable.

## Context

PRD §80 lists “CSRF protection where applicable.” The site’s state‑changing API routes (`POST /api/chat`, `POST /api/contact`, `POST /api/job-fit`, `POST /api/analytics`, `POST /api/feedback`) all accept JSON bodies with `Content-Type: application/json`. Browsers do not send `Content-Type: application/json` in cross‑origin form submissions (a `<form>` submission sends `application/x-www-form-urlencoded` or `multipart/form-data`), so a CSRF attack via a HTML form cannot reach these routes with a JSON body.

However, a cross‑origin request with `Content-Type: text/plain` or `application/x-www-form-urlencoded` can be sent by a `<form>`, and Next.js API routes may parse it. The site must verify that no route accepts a non‑JSON content type for state‑changing operations.

Additionally, SameSite cookie attributes should be reviewed: the site sets no cookies today (session state is in memory or in URL/query), so there are no cookies to protect.

## Requirements

### 1. State‑changing routes reject non‑JSON content types

- `POST /api/chat`, `POST /api/contact`, `POST /api/job-fit`, `POST /api/analytics`, `POST /api/feedback` refuse requests with `Content-Type` other than `application/json` (status 400 or 415).
- No route accepts `application/x-www-form-urlencoded` or `multipart/form-data` for state‑changing operations.

### 2. No cookies are set by the site

- The site sets no cookies (session state is in memory per instance).
- If any cookie is set in the future, it must carry `SameSite=Lax` or `SameSite=Strict` and `HttpOnly`.

### 3. SameSite attribute review

- Confirm no cookie is set without `SameSite`.
- If a cookie is added later, `SameSite=Lax` is the minimum.

## Scope

### In scope

- `app/api/chat/route.ts`, `app/api/contact/route.ts`, `app/api/job-fit/route.ts`, `app/api/analytics/route.ts`, `app/api/feedback/route.ts` — verify they reject non‑JSON content types.
- `next.config.ts` / middleware — confirm no cookies are set.
- `src/lib/` — confirm no cookie‑setting code exists.

### Out of scope

- Implementing a full CSRF token system (not applicable for JSON APIs).
- Implementing authentication (M23.09 covers the review; implementation is a later decision).

## Dependencies

- M22 — complete.
- Existing API routes and their content type handling.

## Files / Areas Expected To Change

- API route files — if any route accepts non‑JSON content types, add a content type check.
- `scripts/measureAccessibility.mts` (created by M23.11; not changed here).

## Implementation Guidance

1. **Read each state‑changing API route** and confirm it checks `request.headers.get('content-type')` starts with `application/json`.
2. **If a route does not check**, add a check that returns 400 or 415 for non‑JSON content types.
3. **Search the source for `cookie` or `set-cookie`** to confirm no cookies are set.
4. **Add a test** that sends a request with `Content-Type: text/plain` to each route and asserts a 400 or 415.
5. **Add a test** that asserts no cookies are set in any response.

## Acceptance Criteria

- Every state‑changing API route rejects non‑JSON content types with 400 or 415.
- No cookie is set by the site.
- A test verifies non‑JSON rejection for each route.
- A test verifies no cookies are set.
- The whole suite passes, lint is clean, typecheck is clean.

## Testing Requirements

- Automated: a test sends `Content-Type: text/plain` to each state‑changing route and asserts 400/415.
- Automated: a test asserts no `set-cookie` header in any route response.
- Automated: the whole suite passes.
- Manual: submit a `<form>` with `application/x-www-form-urlencoded` to `/api/contact` and confirm it is rejected.

## Security / Privacy Considerations

- CSRF protection prevents cross‑origin state changes; no visitor data is exposed.
- No cookies means no cookie‑based tracking.

## Performance / Accessibility Considerations

- Content type checking adds negligible latency.
- A 415 response is still accessible.

## Definition of Done

- Every state‑changing route rejects non‑JSON content types.
- No cookies are set.
- Tests enforce this going forward.
- The whole suite, the lint, the typecheck and the build pass.

## Related Requirements

- PRD §80 — CSRF protection where applicable
- PRD §132 — CSRF