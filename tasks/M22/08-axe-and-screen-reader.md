# M22.08 — The Audit with Axe and with a Screen Reader

## Objective

Run the audit of PRD §131 on the site as it is, write down what it found, and say plainly what is met and what is not.

## Context

PRD §131 asks for five things to be run: axe, the keyboard, the screen reader, the reduced motion and the contrast. PRD §107 asks for axe, Playwright and Lighthouse, and for **no critical accessibility violation**. ROADMAP M22 has the same definition of done: no critical accessibility violation.

**The tools are run on demand.** M21.09 measured the site with Lighthouse, and the decision of M21.08 was that the tool is not a dependency of the repository and that the pipeline does not run it. The audit of axe is the same kind of tool: it needs a browser, the runner of GitHub Actions has no Chrome, and the minutes of the free tier are limited. The audit is therefore run on the machine of the owner, with `npx`, and the numbers are written down. **The checks that do not need a browser are in the pipeline**: the rules of M22.01 are read by the tests, and the tests run on every push.

**The axe of Lighthouse is axe.** The category of the accessibility of Lighthouse is built on axe-core, so the measurement of M21.09 already carried the findings of axe: the failure of the contrast on every page is a finding of axe. The audit of this task is the axe run on its own, on every page, with the detail of every rule.

**The screen reader is a person.** No script reads the site the way a reader of the screen reads it. The pass of the screen reader is written down word by word: what was heard, what was not understood, and what was announced where it should not have been.

## Requirements

### 1. The audit runs, on demand, and it is repeatable

- A script runs axe against the production build of the site, the way `npm start` serves it, for the pages of the site, and it prints the violations with the rule, the page and the element.
- The script is run with `npx`, the same way Lighthouse is: **nothing is added to `package.json`**, and the pipeline of M21.08 does not run it.
- The flags and the settings of the audit are written down, the same way the settings of the Lighthouse of M21.09 are written down, so that the audit can be taken again and compared.
- The script exits with a non-zero code when a violation of the level "critical" is found, and it prints the name of the rule that failed.

### 2. The five checks of PRD §131 are run and written down

- **axe** — the script of the task.
- **The keyboard** — the site is walked with the keyboard alone on the four pages, and what was reached, what was not and where the focus was seen are written down.
- **The screen reader** — the four pages are read with a reader of the screen, and what was heard is written down: the names of the controls, the order of the headings, the announcement of the state, the announcement of the errors.
- **The reduced motion** — the site is opened with the system set to "reduce motion", and what moved is written down.
- **The contrast** — the audit of axe finds it, and the numbers of the rule of M22.01 hold it.

### 3. The report says what is met and what is not

- The report holds the score of the accessibility of Lighthouse for every page that was measured, with the date, the version of the tool and the settings.
- The report holds the violations of axe that were found, page by page, with the rule and the element.
- The report says which of the requirements of PRD §71 are met and which are not, and a requirement that is not met is written down as a requirement that is not met, with the number and the reason that is known.
- The report holds the number of the critical violations, and the definition of done of the milestone is met when it is zero.

### 4. The findings that are left are written down

- A violation that is not fixed by the seven tasks before this one is written down in `TODO.md`, with the rule, the page and the number.

## Scope

### In scope

- `scripts/measureAccessibility.mts` (new)
- `docs/accessibility-results.md` (new)
- `package.json` — the command that runs the audit, and nothing else
- `TODO.md` — the findings that are left
- `docs/performance-results.md` — the score of the accessibility of Lighthouse, next to the other numbers of the milestone

### Out of scope

- Any change to the site: the audit measures and reports, and the fixes are the seven tasks before this one
- The pipeline, which keeps the budget of M21.08 and does not run the audit
- The measurement on a real phone, which is the owner's and is in `TODO.md`
- The security audit of PRD §132, which is M23

## Dependencies

- M22.02, M22.03, M22.04, M22.05, M22.06, M22.07 — the six tasks that change what is audited
- M21.09 — the measurement of Lighthouse, whose script is the pattern of the script of this task
- M22.01 — the rules that hold the changes in the pipeline

## Files / Areas Expected To Change

- `scripts/measureAccessibility.mts` (new)
- `docs/accessibility-results.md` (new)
- `package.json`
- `TODO.md`
- `docs/performance-results.md`

## Implementation Guidance

1. **The script is a script of the machine.** It starts the production build, runs the tool against it, reads the answer, prints the numbers and writes them in the report. It never fails the pipeline, because the pipeline does not run it.
2. **The tool is fetched when it is needed.** `npx @axe-core/cli` against the address of the local server, with the tags of WCAG 2.2 A and AA. Nothing is added to `package.json` for the tool itself, only the command of the script.
3. **The settings are written down.** The pages that are measured, the tags of the rules, the version of the tool and the version of the browser, the date. A number that was taken with different settings is not a number that can be compared.
4. **The rules of M22.01 are read by the script too.** The audit is the tool and the rules are the repository: the script says that the contrast, the focus and the motion are held by the rules, and the tool finds what the rules cannot.
5. **The screen reader is written down word by word.** "The button says 'Toggle theme' and the state of the theme is not announced" is a finding. "Something felt wrong" is not.
6. **The number of the critical violations is the number of the definition of done.** It is zero or it is not, and the report says which.

## Acceptance Criteria

- `npm run a11y:audit` runs axe against the production build of the site for the pages of the site, prints the violations with the rule, the page and the element, and exits with a non-zero code when a critical violation is found
- Nothing of the tool is a dependency of the repository, and the pipeline of M21.08 does not run it
- The flags, the pages, the tags of the rules, the date and the versions of the tool and of the browser are written down in the report
- The five checks of PRD §131 are run and written down: axe, the keyboard, the screen reader, the reduced motion and the contrast
- The report holds the score of the accessibility of Lighthouse for every page that was measured, and it says which requirements of PRD §71 are met and which are not
- The number of the critical violations is written down, and the definition of done of the milestone is met when it is zero
- Every violation that is left is written down in `TODO.md` with the rule, the page and the number
- The whole suite passes, the lint is clean, the typecheck is clean, and the build succeeds

## Testing Requirements

- Manual: the audit was run against the production build and its output was read page by page
- Manual: the site was walked with the keyboard alone on the four pages, and what was reached and what was not was written down
- Manual: the four pages were read with a reader of the screen, and what was heard was written down word by word
- Manual: the site was opened with the system set to "reduce motion", and what moved was written down
- Manual: the Lighthouse accessibility was measured again for the four pages and the score was compared with the 95 and 96 of 2026-12-22
- The whole suite, the lint, the typecheck and the build were run after the task and they pass

## Security / Privacy Considerations

- The measurement is made against the local server of the machine. Nothing is sent to a third party except the request that the tool makes to the site it measures.
- The report holds numbers, the names of the pages, the names of the rules and the text of the elements that fail. It holds no body, no cookie, no address of a visitor and no credential.
- The tool writes its report into a file of the machine that is deleted afterwards, the same way the script of M21.09 does.

## Performance / Accessibility Considerations

- This is the task that holds the milestone to its definition of done. PRD §71 and PRD §131 are the requirements, and they are written down as they were met.
- The audit adds nothing to the bundle of the site: it is a script of the machine and it runs outside it.
- The score of the accessibility is not allowed to go down: PRD §108 says it in as many words, and the report of the task holds the number of before and the number of after.

## Definition of Done

- The five checks of PRD §131 are run and written down
- The number of the critical violations is zero, or the definition of done is not met and it is said so
- The report says which requirements are met and which are not, with the numbers
- The procedure can be taken again by somebody else
- The whole suite, the lint, the typecheck and the build pass

## Related Requirements

- PRD §71 — WCAG 2.2 AA
- PRD §107 — axe, Playwright and Lighthouse; no critical accessibility violations
- PRD §108 — Accessibility 95+
- PRD §131 — Milestone 22: axe, keyboard testing, screen reader testing, reduced-motion testing, contrast testing
- ROADMAP M22 — the definition of done of the milestone
- M21.09 — the measurement of Lighthouse, the pattern of the script
