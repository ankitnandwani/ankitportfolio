# M23.10 – Database Security Audit

## Objective

Verify that the knowledge base database (Supabase with pgvector) is secure: row level security is enabled, database credentials are not exposed in client‑side code, queries are parameterised, and no visitor input reaches the database.

## Context

PRD §132 lists “database security.” The site uses Supabase PostgreSQL with pgvector for the knowledge base (M13). The database schema, row level security, and the `match_knowledge_chunks` function were set up during M13. The Supabase client is created on demand (not at module load) to avoid build failures without a project.

DECISIONS.md records that:
- Row level security is enabled on the tables.
- The pipeline writes with the service role key (which bypasses RLS).
- The search function is revoked from `PUBLIC`; only the service role key may call it.
- The search function is `match_knowledge_chunks`.

This must be verified: RLS might be enabled but not correctly configured, the service role key might leak to the browser, or a raw SQL query might exist.

## Requirements

### 1. Database credentials are not exposed to the browser

- `src/lib/env.ts` keeps `SUPABASE_URL`, `SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` in the server‑only schema.
- No `"use client"` file imports `src/lib/supabase.ts` or reads `process.env.SUPABASE_*`.
- The browser bundle does not contain `SUPABASE_SERVICE_ROLE_KEY` or any database connection string.

### 2. Row level security is enabled

- The knowledge base tables have RLS enabled.
- The `match_knowledge_chunks` function is revoked from `PUBLIC`; only the service role may call it.
- Visitor queries go through the service role client (server‑side only), never through the anon key from the browser.

### 3. All database queries are parameterised

- No raw SQL string is constructed with visitor input.
- The `match_knowledge_chunks` function receives the embedding and threshold as parameters.
- No `rpc()` call passes raw SQL.

### 4. Visitor input never reaches the database

- The chat, contact form, job fit analyzer, and analytics proxy do not write to Supabase.
- The ingestion pipeline writes only version‑controlled data files.

## Scope

### In scope

- `src/lib/supabase.ts` — client creation (on demand, server‑side).
- `src/lib/knowledge/retrieval.ts` — queries the knowledge base.
- `src/lib/knowledge/ingestion.ts` or similar — writes chunks (service role only).
- `src/lib/env.ts` — verifies server‑only database variables.
- `src/` — all client components (verify none import supabase).

### Out of scope

- The Supabase project configuration (managed service; RLS is configured per DECISIONS.md).
- Database migrations (already applied; this is an audit, not a schema change).

## Dependencies

- M22 — complete.
- `src/lib/supabase.ts` — existing client creation.
- `src/lib/knowledge/retrieval.ts` — existing retrieval code.

## Files / Areas Expected To Change

- None expected (this is an audit task); if a credential leak or raw SQL is found, the fix is in the file that has it.
- `scripts/measureAccessibility.mts` (created by M23.11; not changed here).

## Implementation Guidance

1. **Read `src/lib/supabase.ts`** and confirm the client is created on demand and only on the server.
2. **Read `src/lib/env.ts`** and confirm database variables are server‑only.
3. **Read `src/lib/knowledge/retrieval.ts`** and confirm queries use the Supabase client API, not raw SQL.
4. **Scan all `"use client"` files** for imports of `src/lib/supabase.ts` or reads of `process.env.SUPABASE_*`.
5. **Add a test** that asserts `src/lib/env.ts` public schema contains no database variables.
6. **Add a test** that greps the source tree for raw SQL patterns (`SELECT`, `INSERT`, `UPDATE`, `DELETE` with template literals).
7. **Run `next build`** and inspect client bundles for `SUPABASE_SERVICE_ROLE_KEY` or `SUPABASE_URL`.

## Acceptance Criteria

- `src/lib/env.ts` public schema contains no database variables.
- No `"use client"` file imports `src/lib/supabase.ts`.
- No source file constructs a SQL string with visitor input.
- The production build contains no database credentials in client bundles.
- A test enforces this going forward.
- The whole suite passes, lint is clean, typecheck is clean.

## Testing Requirements

- Automated: a test reads `src/lib/env.ts` and asserts no database variables in the public schema.
- Automated: a test greps for raw SQL construction patterns.
- Automated: the whole suite passes.
- Manual: `next build` and `grep` over `.next/` for `SUPABASE_SERVICE_ROLE_KEY`.

## Security / Privacy Considerations

- No database credentials are exposed in test output.
- No visitor data is written to the database during testing.

## Performance / Accessibility Considerations

- None; this is a source‑code and build audit.

## Definition of Done

- No database credential reaches the browser.
- No raw SQL injection vector exists.
- A test enforces this going forward.
- The whole suite, the lint, the typecheck and the build pass.

## Related Requirements

- PRD §80 — server‑side API keys, SQL injection protection
- PRD §132 — database security, API key exposure
- DECISIONS.md — RLS and service role key decisions (M13)