# M23.11 – Security Audit Script and Report

## Objective

Create a repeatable verification script that runs all M23 security checks against the production build, and write the audit report to `docs/accessibility-results.md` documenting what was checked, what was found, and whether the definition of done (no critical vulnerabilities) is met.

## Context

M23.01 through M23.10 implement and audit individual security controls. M23.11 ties them together: a script that can be run on demand (like `npm run perf:lighthouse` for performance) to verify the security posture, and a report document that records the results.

The script follows the pattern of `scripts/measureLighthouse.mts` and `scripts/measureAccessibility.mts`: it starts the production build, runs checks against it, prints results, and writes a report.

## Requirements

### 1. The audit script

- `scripts/measureAccessibility.mts` starts the production build (the way `npm start` serves it).
- It runs the security checks defined by M23.01 through M23.10:
  - Security headers and CSP are present on every route.
  - No API key is exposed in client‑side code.
  - No XSS vector exists in components that render visitor text.
  - No SQL injection vector exists in database queries.
  - Rate limiting is enforced on every state‑changing route with correct headers.
  - CSRF protection (non‑JSON content type rejection) is present on every state‑changing route.
  - No PII leaks through API responses.
  - No database credential reaches the browser.
  - No authentication bypass exists.
- It prints each check’s result (pass/fail) with the rule, the route, and the element.
- It exits with a non‑zero code when a critical vulnerability is found.
- Nothing is added to `package.json` for the tool itself; only the `a11y:audit` command (added by M23.01 or here).
- The pipeline of M21.08 does not run it (it is run on demand).

### 2. The report

- `docs/accessibility-results.md` is written by the script (or by hand after the first run).
- It holds the date, the tool version (Node.js, Next.js), the routes checked, and the settings.
- It lists every check, its result (pass/fail), and the details (rule, route, element).
- It holds the number of critical vulnerabilities found.
- It says which requirements of PRD §71 and PRD §80 are met and which are not.
- It says whether the definition of done (no critical vulnerabilities) is met.
- The report can be re‑run and compared with the previous version.

## Scope

### In scope

- `scripts/measureAccessibility.mts` — the audit script.
- `docs/accessibility-results.md` — the audit report.
- `package.json` — the `a11y:audit` command.

### Out of scope

- Fixing vulnerabilities found by the script (that is a separate task).
- Running the script in CI (it is run on demand, like Lighthouse).
- axe (M22.08 covers the axe audit separately; this script focuses on the custom security checks).

## Dependencies

- M23.01 through M23.10 — all security checks must be implemented before the script can run them.
- M21 — the production build must exist (the script starts it).

## Files / Areas Expected To Change

- `scripts/measureAccessibility.mts` — new script.
- `docs/accessibility-results.md` — new report.
- `package.json` — add `a11y:audit` command.

## Implementation Guidance

1. **Model the script on `scripts/measureLighthouse.mts`** and `scripts/measureAccessibility.mts` (M22.08): start the build server, run checks, print results, write a report.
2. **Each check is a function** that returns `{ passed: boolean, rule: string, route?: string, element?: string, note?: string }`.
3. **The script prints a table** of results (route, check, status, detail) and a summary (total checks, passed, failed, critical).
4. **The report is Markdown** and includes a settings table, a results table, a definition of done statement, and a “measurement again” section.
5. **The script exits 0 when no critical vulnerabilities are found, 1 otherwise.**
6. **Do not write any secret to the report**; report only rule names, routes, and pass/fail status.

## Acceptance Criteria

- `npm run a11y:audit` starts the production build, runs all security checks, prints results, and exits 0 when no critical vulnerability is found.
- `npm run a11y:audit` exits 1 when a critical vulnerability is found.
- `docs/accessibility-results.md` is written with date, tool versions, routes, settings, results, and definition of done.
- The report can be re‑run and compared with the previous version.
- Nothing is added to `package.json` except the `a11y:audit` command.
- The pipeline does not run the script.
- The whole suite passes, lint is clean, typecheck is clean, build succeeds.

## Testing Requirements

- Automated: the script itself is tested by running it against the production build.
- Automated: each individual check function is unit‑tested (from M23.01 through M23.10).
- Manual: run `npm run a11y:audit` and confirm it produces a report and exits 0.
- Manual: break one check (e.g., remove a security header) and confirm the script exits 1.

## Security / Privacy Considerations

- The script does not write any secret to the report; it reports only rule names, routes, and pass/fail status.
- No visitor data is sent anywhere during the audit.

## Performance / Accessibility Considerations

- The script starts the production build server and makes HTTP requests to it; this is the same cost as `measureLighthouse.mts`.
- The script is run on demand, not on every page load.

## Definition of Done

- `npm run a11y:audit` exists and runs all security checks.
- The script exits 0 when no critical vulnerability is found, 1 otherwise.
- `docs/accessibility-results.md` is written.
- The whole suite, the lint, the typecheck and the build pass.

## Related Requirements

- PRD §80 — all security requirements
- PRD §132 — security audit
- PRD §105 — adversarial test suite (M23.08 covers the tests; this script runs them)
- ROADMAP M23 — Security Audit
- M21.09 — the Lighthouse measurement script (pattern for this script)
- M22.08 — the axe accessibility audit (pattern for this script)