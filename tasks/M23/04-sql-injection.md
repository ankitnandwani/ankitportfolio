# M23.04 – SQL Injection Protection Audit

## Objective

Verify that every database query the site sends to Supabase uses parameterised queries and never interpolates visitor input into SQL text, so that a SQL injection attack cannot read or modify the knowledge base.

## Context

PRD §80 lists “SQL injection protection.” The site uses Supabase with pgvector for the knowledge base (`src/lib/knowledge/`). Supabase queries are built with the Supabase client (`supabase.from(...).select(...).eq(...)` style), which parameterises values by default. However, this must be verified: a future developer could write a raw SQL string with interpolated input.

The knowledge base stores document chunks with embeddings and metadata (classification, source type, title, version). Visitor input reaches the database only indirectly: the retrieval service queries stored chunks based on an embedding, and visitor text is never inserted into the database (only read). The ingestion pipeline writes chunks from version‑controlled data files, not from visitor input.

## Requirements

### 1. No raw SQL with interpolated input

- No file in `src/lib/knowledge/` or `src/lib/` constructs a SQL string by concatenating visitor input.
- All Supabase queries use the client’s parameterised API (`eq`, `ilike`, `order`, `match_knowledge_chunks` with parameters).
- No `rpc()` call passes visitor input as raw SQL.

### 2. Visitor input never reaches the database

- The chat, contact form, job fit analyzer, and analytics proxy do not write visitor text to Supabase.
- The ingestion pipeline writes only version‑controlled data files, not visitor input.

## Scope

### In scope

- `src/lib/knowledge/` — retrieval and pipeline code.
- `src/lib/ai/orchestration.ts` — queries the knowledge base.
- `src/lib/githubService.ts` — queries the GitHub API (not SQL, but external data).
- `app/api/chat/route.ts`, `app/api/contact/route.ts`, `app/api/job-fit/route.ts` — do not write to Supabase.

### Out of scope

- The Supabase database itself (managed service; RLS is configured per DECISIONS.md).
- The GitHub API (external service; not SQL).

## Dependencies

- M22 — complete.
- `src/lib/knowledge/` — existing retrieval and pipeline code.

## Files / Areas Expected To Change

- None expected (this is an audit task); if raw SQL is found, the fix is in the file that constructs it.
- `scripts/measureAccessibility.mts` (created by M23.11; not changed here).

## Implementation Guidance

1. **Read every file that queries Supabase** (`src/lib/knowledge/retrieval.ts`, `src/lib/knowledge/retrieval.ts` callers) and confirm every query uses the Supabase client API, not raw SQL.
2. **Read `src/lib/knowledge/retrieval.ts`** and confirm the `match_knowledge_chunks` RPC call passes the embedding and threshold as parameters, not interpolated SQL.
3. **Read every file that writes to Supabase** (the ingestion pipeline) and confirm it writes only version‑controlled data, not visitor input.
4. **Add a test** that greps the source tree for SQL‑like string concatenation (`SELECT`, `INSERT`, `UPDATE`, `DELETE` combined with template literals or `+` on visitor variables).
5. **Add a test** that asserts the retrieval RPC call passes parameters, not interpolated SQL.

## Acceptance Criteria

- No file constructs a SQL string by concatenating visitor input.
- All Supabase queries use parameterised client API calls.
- No visitor input reaches the database.
- A test asserts no raw SQL construction exists.
- The whole suite passes, lint is clean, typecheck is clean.

## Testing Requirements

- Automated: a test greps for SQL keyword + template literal concatenation patterns.
- Automated: a test asserts the retrieval RPC call uses parameters.
- Automated: the whole suite passes.
- Manual: review `src/lib/knowledge/retrieval.ts` for any raw SQL.

## Security / Privacy Considerations

- No visitor data is sent to the database during testing.
- No database credentials are exposed in test output.

## Performance / Accessibility Considerations

- None; this is a source‑code audit.

## Definition of Done

- No SQL injection vector exists in any database query.
- A test enforces this going forward.
- The whole suite, the lint, the typecheck and the build pass.

## Related Requirements

- PRD §80 — SQL injection protection
- PRD §132 — injection, database security