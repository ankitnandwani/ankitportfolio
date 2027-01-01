# M23.02 – API Key Exposure Audit

## Objective

Verify that no API key or secret — especially `GEMINI_API_KEY` — is exposed in client‑side JavaScript, in environment variables published to the browser, or in any bundle shipped to a visitor.

## Context

PRD §80 says “Gemini API keys must NEVER be exposed in client‑side JavaScript.” `src/lib/env.ts` already keeps `GEMINI_API_KEY` server‑only: the public env schema holds only `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_SENTRY_DSN`, while `GEMINI_API_KEY`, `GEMINI_MODEL`, `GEMINI_EMBEDDING_MODEL`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GITHUB_TOKEN`, `SENTRY_DSN`, `UPSTASH_*` and `POSTHOG_*` are in the server‑only schema. The browser branch of `env.ts` validates only `NEXT_PUBLIC_SITE_URL`.

However, this must be verified, not assumed: a future change could accidentally import a server‑only module into a client component, or a build could inline a secret.

## Requirements

### 1. No server secret reaches the browser

- `src/lib/env.ts` validates server secrets only on the server; the client branch never reads them.
- No file imported by a client component (`"use client"`) imports `src/lib/env.ts` directly (it may import `src/siteConfig.ts` or other safe wrappers).
- No client‑side file contains the string `GEMINI_API_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `GITHUB_TOKEN`, `SENTRY_DSN`, `POSTHOG_KEY`, or any other secret as a literal or as an environment variable read.

### 2. Build output contains no secrets

- The production build does not embed any server secret in any client bundle.
- `next build` does not fail because of a missing server variable (the pipeline copies `.env.example` over `.env.local`).

## Scope

### In scope

- `src/lib/env.ts` — verifies the split between public and server schemas.
- `src/` — all client components (`"use client"`) and their imports.
- `next.config.ts` — verifies no environment variable is inlined into client code via `env` or `serverRuntimeConfig`.
- `.env.example` — verifies no placeholder secret is committed that could be copied into a client bundle.

### Out of scope

- Rotating or generating keys (operational concern).
- The Sentry DSN (`NEXT_PUBLIC_SENTRY_DSN`) — it is intentionally public and not a secret.

## Dependencies

- M22 — complete.
- `src/lib/env.ts` — the existing split between public and server schemas.

## Files / Areas Expected To Change

- None expected (this is an audit task); if a secret is found, the fix is in the file that exposes it.
- `scripts/measureAccessibility.mts` (created by M23.11; not changed here).

## Implementation Guidance

1. **Read `src/lib/env.ts`** and confirm the public schema contains only non‑secret variables.
2. **Scan every `"use client"` file** for imports of `src/lib/env.ts` or reads of `process.env.GEMINI_API_KEY`, `process.env.SUPABASE_SERVICE_ROLE_KEY`, etc.
3. **Scan all source files** for string literals that look like secrets (API keys, tokens, DSNs).
4. **Run `next build`** and inspect the client bundles for embedded secrets (search the `.next` output for `GEMINI_API_KEY`, `sk-`, `sentry`, etc.).
5. **Add a test** that reads `src/lib/env.ts` and asserts the public schema contains no secret variable names.

## Acceptance Criteria

- `src/lib/env.ts` public schema contains only `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_SENTRY_DSN`.
- No `"use client"` file imports `src/lib/env.ts`.
- No source file contains a hardcoded API key, token, DSN, or secret.
- A test asserts the public env schema has no secret variables.
- The production build succeeds and contains no server secret in any client bundle.
- The whole suite passes, lint is clean, typecheck is clean.

## Testing Requirements

- Automated: a test reads `src/lib/env.ts` and asserts the public schema variables.
- Automated: a test greps the source tree for known secret patterns (API key prefixes, DSN patterns).
- Automated: the whole suite passes.
- Manual: `next build` succeeds and `grep` over `.next/` finds no `GEMINI_API_KEY`, `sk-`, or `SUPABASE_SERVICE_ROLE_KEY`.

## Security / Privacy Considerations

- The audit itself does not write any secret to its output; it only reports whether a secret was found (yes/no).
- No secret is committed to the repository.

## Performance / Accessibility Considerations

- None; this is a source‑code audit.

## Definition of Done

- No server secret is reachable from client‑side code.
- A test enforces this going forward.
- The whole suite, the lint, the typecheck and the build pass.

## Related Requirements

- PRD §80 — server‑side API keys, “Gemini API keys must NEVER be exposed in client‑side JavaScript”
- PRD §132 — API key exposure