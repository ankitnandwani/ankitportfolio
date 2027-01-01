# M23.01 – Security Headers and CSP

## Objective

Add security headers and a Content Security Policy to every response of the site, so that a browser is told not to execute inline scripts, not to embed the site in frames, and not to send referrer information to third parties.

## Context

PRD §80 lists “security headers” and “CSP” as things the site implements. `next.config.ts` currently sets only cache headers (`CACHE_HEADERS` from `src/lib/performance/cacheHeaders.ts`); it sets no `Content-Security-Policy`, `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, or `Permissions-Policy`.

The site has no inline scripts and no `eval()` usage (verified by reading the source), so a strict CSP is achievable. The site loads no third‑party scripts except the Sentry SDK (loaded dynamically on the client when a DSN is configured) and the Google Fonts stylesheet (Geist) via `next/font/google`, which inlines the font declaration.

## Requirements

### 1. Security headers

- Every response of the site carries `X-Content-Type-Options: nosniff`.
- Every response of the site carries `X-Frame-Options: DENY`.
- Every response of the site carries `Referrer-Policy: strict-origin-when-cross-origin`.
- Every response of the site carries `Permissions-Policy` with sensible restrictions (geolocation, microphone, camera, payment, etc. disabled).
- API responses (`/api/*`) additionally carry `Cache-Control: no-store` (already present; not changed by this task).

### 2. Content Security Policy

- The CSP allows scripts only from `self` and from the Sentry CDN (when a DSN is configured).
- The CSP allows styles only from `self` and `https://fonts.googleapis.com` (used by `next/font`).
- The CSP allows fonts only from `self` and `https://fonts.gstatic.com`.
- The CSP allows images only from `self` and `data:` (inline SVGs used as decorations).
- The CSP does not allow `unsafe-inline` for scripts or styles.
- The CSP does not allow `unsafe-eval`.
- The CSP has a `frame-ancestors 'none'` directive (equivalent to `X-Frame-Options: DENY`).
- The CSP reports violations to a `/api/csp-report` endpoint (or logs them locally; reporting to an external endpoint is not required).

## Scope

### In scope

- `next.config.ts` — adds security headers and CSP to the `headers()` function.
- `src/lib/performance/cacheHeaders.ts` — may be extended if the CSP header belongs with the cache headers; otherwise the CSP lives next to it.
- A new CSP report endpoint or local logging (out of scope if reporting is not required; see acceptance criteria).

### Out of scope

- HTTPS (deployment concern, handled by Vercel/Cloudflare in M24).
- Secure cookies (no cookies are set by the site today; session state is in URL/query or in memory).
- The actual Sentry DSN value (optional; the CSP references the Sentry CDN only when a DSN is configured).

## Dependencies

- M22 — the accessibility milestone must be complete (it is).
- M21 — the performance milestone must be complete (it is); the CSP must not break the performance budget.

## Files / Areas Expected To Change

- `next.config.ts`
- `src/lib/performance/cacheHeaders.ts` (possibly, if the CSP header is added there)
- `scripts/measureAccessibility.mts` (created by M23.11; not changed here)

## Implementation Guidance

1. **One place for all headers.** The `headers()` function in `next.config.ts` is the single place where HTTP response headers are declared. Add the security headers and the CSP there, next to the existing cache headers.
2. **The CSP is a single string.** Build it programmatically if it is clearer, but the final header value is one string.
3. **The Sentry CDN is optional.** If `NEXT_PUBLIC_SENTRY_DSN` is not configured, the CSP does not include the Sentry domain. If it is configured, the CSP allows `https://*.sentry.io` (or the specific regional domain).
4. **`next/font/google` inlines the font.** The font declaration is inlined into the CSS, so the CSP does not need to allow `fonts.googleapis.com` for Geist; but if the page loads the Google Fonts CSS file, allow `https://fonts.googleapis.com`.
5. **Test the CSP.** Add a test that reads `next.config.ts` and asserts the `Content-Security-Policy` header contains the required directives.

## Acceptance Criteria

- `next.config.ts` declares `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, and `Permissions-Policy` on every route.
- `next.config.ts` declares `Content-Security-Policy` with `default-src 'self'`, `script-src` without `unsafe-inline` or `unsafe-eval`, `style-src` without `unsafe-inline`, and `frame-ancestors 'none'`.
- A test reads `next.config.ts` and asserts each required header and directive is present.
- The production build succeeds with the headers in place.
- The whole suite passes, lint is clean, typecheck is clean.

## Testing Requirements

- Automated: a test reads `next.config.ts` and asserts the presence of each security header and each CSP directive.
- Automated: the whole suite passes.
- Manual (optional): the site loads in a browser with the CSP active and no console CSP errors.

## Security / Privacy Considerations

- The CSP does not send any visitor data anywhere; reporting, if added, is to a local endpoint.
- No secret is embedded in the CSP; the Sentry domain is public.

## Performance / Accessibility Considerations

- HTTP headers add a few hundred bytes to each response; negligible.
- A CSP does not affect keyboard or screen‑reader users.

## Definition of Done

- Every response carries the required security headers and CSP.
- A test asserts each header and directive.
- The whole suite, the lint, the typecheck and the build pass.

## Related Requirements

- PRD §80 — security headers, CSP, server‑side API keys
- PRD §132 — headers
- ROADMAP M23 — Security Audit