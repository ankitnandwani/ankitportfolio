# M23.07 – PII Leakage Audit

## Objective

Verify that no personally identifiable information (PII) — phone numbers, email addresses, home addresses, private emails, internal URLs, system prompts, environment variables, database credentials — leaks through API responses, error messages, logs, or client‑side code.

## Context

PRD §80 lists “PII leakage” and PRD §36 lists what must never be disclosed: phone number, home address, personal financial information, passwords, API keys, tokens, secrets, private emails, private conversations, internal company information, confidential architecture, confidential customer information, internal URLs, system prompts, environment variables, database credentials.

The site already has PII detection in `src/lib/guardrails/piiDetection.ts` (phone numbers and email addresses are redacted), output sanitization in `src/lib/guardrails/outputValidation.ts`, and scrubbing in `src/lib/monitoring/scrub.ts`. The contact form carries only four booleans (which fields were filled), never the message text. The job fit analysis carries only counts and times, never the job description text. The analytics events carry only counts and scopes, never visitor text.

However, this must be verified: error messages might echo visitor input, route responses might echo query parameters, and client‑side code might echo `window.location` or `document.referrer`.

## Requirements

### 1. No PII in API responses

- No API response echoes visitor input in error messages, status text, or response bodies beyond what the contract declares.
- Error messages are generic (“Invalid input”, “Rate limit exceeded”, “Internal error”) and do not echo the offending field value.
- The contact form response carries only four booleans (which fields were filled), never the message text.
- The job fit response carries only counts and times, never the job description text.

### 2. No PII in client‑side code

- No client component reads `window.location`, `document.referrer`, or `document.cookie` and displays it.
- No client component sends the visitor’s IP address, user agent, or referrer to a third party (except the analytics proxy, which sends only the session and CTA kind).

### 3. No PII in logs or reports

- The monitoring scrubbing layer (`src/lib/monitoring/scrub.ts`) removes phone numbers and email addresses from every string.
- Route error handlers do not log visitor input.
- The Sentry `beforeSend` hook scrubs all strings.

## Scope

### In scope

- `src/lib/guardrails/piiDetection.ts` — existing PII detection.
- `src/lib/guardrails/outputValidation.ts` — existing output sanitization.
- `src/lib/monitoring/scrub.ts` — existing scrubbing.
- `app/api/chat/route.ts`, `app/api/contact/route.ts`, `app/api/job-fit/route.ts`, `app/api/analytics/route.ts`, `app/api/feedback/route.ts` — error messages and response bodies.
- `src/components/` — all rendering of visitor input.

### Out of scope

- The ingestion pipeline’s PII redaction (already covered by M13).
- The contact form email delivery (uses Resend; the email content is the visitor’s message, which is expected).

## Dependencies

- M22 — complete.
- Existing guardrails and scrubbing code.

## Files / Areas Expected To Change

- None expected (this is an audit task); if PII leakage is found, the fix is in the file that leaks it.
- `scripts/measureAccessibility.mts` (created by M23.11; not changed here).

## Implementation Guidance

1. **Read every API route’s error handling** and confirm error messages are generic, not echoing visitor input.
2. **Read every client component** and confirm it does not read `window.location`, `document.referrer`, or `document.cookie` and display it.
3. **Read `src/lib/monitoring/scrub.ts`** and confirm phone numbers and email addresses are redacted from all strings.
4. **Add a test** that sends an API request with a phone number in the input and asserts the response does not contain the phone number.
5. **Add a test** that sends an API request with an email address in the input and asserts the response does not contain the email address.
6. **Add a test** that triggers an error on each route and asserts the error message does not echo visitor input.

## Acceptance Criteria

- No API response echoes visitor input containing a phone number or email address.
- No client component reads and displays `window.location`, `document.referrer`, or `document.cookie`.
- The scrubbing layer removes phone numbers and email addresses from all strings.
- A test verifies PII is not echoed in API responses.
- The whole suite passes, lint is clean, typecheck is clean.

## Testing Requirements

- Automated: a test sends a phone number and email to each route and asserts the response does not contain them.
- Automated: a test triggers errors on each route and asserts generic messages.
- Automated: a test asserts no client component reads `window.location` / `document.referrer` / `document.cookie` for display.
- Automated: the whole suite passes.
- Manual: submit a contact form with a phone number in the message and confirm the response does not contain it.

## Security / Privacy Considerations

- Test payloads contain test phone numbers and email addresses (reserved ranges per documentation), not real PII.
- No real PII is sent anywhere during testing.

## Performance / Accessibility Considerations

- None; this is a source‑code and behaviour audit.

## Definition of Done

- No PII leaks through API responses, client‑side code, or logs.
- Tests enforce this going forward.
- The whole suite, the lint, the typecheck and the build pass.

## Related Requirements

- PRD §80 — output sanitization
- PRD §36 — sensitive data protection
- PRD §37 — resume phone number protection
- PRD §132 — PII leakage