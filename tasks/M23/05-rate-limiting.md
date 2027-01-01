# M23.05 – Rate Limiting Audit

## Objective

Verify that every API route that accepts visitor input enforces rate limiting, so that a visitor cannot exhaust the model’s free tier, spam the contact form, or overwhelm the GitHub API.

## Context

PRD §80 lists “rate limiting.” Rate limiters already exist:

- Chat: `src/lib/ai/rateLimiter.ts` — 20 messages per 30 minutes, 100 per day (default), configurable via `RATE_LIMIT_*` env vars.
- Contact form: `src/lib/contact/rateLimiter.ts` — 3 requests per 30 minutes, 5 per day.
- Job fit analyzer: `src/lib/jobFit/policy.ts` — 5 requests per 30 minutes, 10 per day.
- Analytics proxy: `src/lib/analytics/proxy.ts` — 100 events per minute, 1000 per day (fixed, not configurable).

Each limiter uses an in‑memory store keyed by the visitor’s IP address (`x-forwarded-for` header). Each route returns `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` headers and `Retry-After` on 429.

## Requirements

### 1. Every state‑changing route is rate limited

- `POST /api/chat` — rate limited (existing).
- `POST /api/contact` — rate limited (existing).
- `POST /api/job-fit` — rate limited (existing).
- `POST /api/analytics` — rate limited (existing).
- `POST /api/feedback` — rate limited (existing; verify).

### 2. Rate limit headers are present on every response

- `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset` on every response.
- `Retry-After` on 429 responses.

### 3. Limits are per visitor and per route

- A visitor who exhausts the chat limit cannot bypass it by using the contact form (separate stores, separate namespaces).
- The rate limiter state is per instance (accepted per PRD §48); this is documented, not fixed.

## Scope

### In scope

- `app/api/chat/route.ts` — verify rate limiting is applied.
- `app/api/contact/route.ts` — verify rate limiting is applied.
- `app/api/job-fit/route.ts` — verify rate limiting is applied.
- `app/api/analytics/route.ts` — verify rate limiting is applied.
- `app/api/feedback/route.ts` — verify rate limiting is applied (existing code may not have it).
- `src/lib/ai/rateLimiter.ts` — existing chat limiter.
- `src/lib/contact/rateLimiter.ts` — existing contact limiter.
- `src/lib/jobFit/policy.ts` — existing analyzer limiter.
- `src/lib/analytics/proxy.ts` — existing proxy limiter.

### Out of scope

- GET routes (read‑only; no state change).
- Shared rate limit store (Upstash Redis) — optional, not implemented; in‑memory store is accepted per PRD §48.

## Dependencies

- M22 — complete.
- Existing rate limiter modules.

## Files / Areas Expected To Change

- `app/api/feedback/route.ts` — if it lacks rate limiting, add it.
- `scripts/measureAccessibility.mts` (created by M23.11; not changed here).

## Implementation Guidance

1. **Read each API route** and confirm it calls a rate limiter before processing the request.
2. **Read each limiter** and confirm it has separate stores/namespaces so limits do not bleed between routes.
3. **Read each route response** and confirm it carries rate limit headers.
4. **If `/api/feedback` lacks rate limiting**, add it using the same pattern as the other routes.
5. **Add a test** that makes requests to each route and asserts rate limit headers are present.
6. **Add a test** that exceeds a route’s limit and asserts a 429 with `Retry-After`.

## Acceptance Criteria

- Every state‑changing API route enforces rate limiting.
- Every response carries `X-RateLimit-Limit`, `X-RateLimit-Remaining`, `X-RateLimit-Reset`.
- Every 429 response carries `Retry-After`.
- Rate limits are isolated between routes (contact limits do not affect chat limits).
- A test verifies headers and 429 behaviour.
- The whole suite passes, lint is clean, typecheck is clean.

## Testing Requirements

- Automated: a test sends requests to each route and checks rate limit headers.
- Automated: a test exceeds each route’s limit and asserts 429 + `Retry-After`.
- Automated: a test verifies contact limits do not affect chat limits.
- Automated: the whole suite passes.
- Manual: send more than the limit of requests to the chat endpoint and confirm a 429.

## Security / Privacy Considerations

- Rate limiting uses the visitor’s IP address (`x-forwarded-for`); this is personal data but is not stored or logged beyond the in‑memory window.
- No rate limit data leaves the server.

## Performance / Accessibility Considerations

- Rate limiting adds negligible latency (in‑memory store).
- A 429 response is still accessible (it is a normal HTTP response with a message).

## Definition of Done

- Every state‑changing route rate limits and returns the correct headers.
- A test verifies this going forward.
- The whole suite, the lint, the typecheck and the build pass.

## Related Requirements

- PRD §80 — rate limiting
- PRD §48 — rate limits are per instance, accepted for low traffic
- PRD §132 — rate limiting