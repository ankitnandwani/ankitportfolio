# M22.01 — Put the Rules of the Accessibility in the Repository

## Objective

Write the rules of the accessibility of the site into the repository, so that the fixes that follow are held by something and not only by a report.

## Context

The rules of M21 are the pattern that the repository already knows: the rules of the size live in `src/lib/performance/budgets.ts`, the rules of the fonts in `src/lib/performance/fontPreloads.ts`, the rules of the pictures in `src/lib/performance/imageRules.ts` and the rules of the cache in `src/lib/performance/cacheHeaders.ts`. The tests of the repository read them, and the measurement of `npm run perf:budget` uses them as they are. **A rule that lives in the repository is held by the test suite; a rule that lives in a document is held by nothing.**

The accessibility has no rule of its own today. The measurement of M21.09 found the failure of the contrast of the design system, and the fix of it would be one line of colour that the next change would take back, unless something holds it.

Three of the rules of the accessibility can be held without a browser, and they are the three that the milestone fixes:

- **The contrast** is a computation. The ratio of two colours is a number, and the pairs of the design system that carry a text are known.
- **The focus** is read from the source. The site writes `focus:outline-none` in a few places; the rule says that a focus that is removed must be replaced by one that is seen.
- **The motion** is read from the stylesheet. Every animation and every transition that the site declares must be covered by the rule of the reduced motion.

## Requirements

### 1. The rule of the contrast

- The module computes the contrast of two colours the way WCAG 2.2 defines it, and it computes it in the repository, not with a dependency.
- The rule names the pairs of the design system that carry a text: the text on the background, the text on the surface, the muted text on the surface, and the accent on the background and on the surface.
- A pair of colours that carries a text of the ordinary size must reach **4.5**, and a pair that carries a large text must reach **3.0**. The rule says which pairs are of the ordinary size and which are of the large size.
- The rule fails when a pair is under its number, and it names the pair and the two numbers.
- The colours of the two themes are both in the rule: the light theme and the dark theme.

### 2. The rule of the focus

- The rule reads the source of the site and fails when a focus is removed and nothing that is seen replaces it.
- The rule reads the stylesheet and fails when the site declares a focus that is not seen on the light theme or on the dark one.
- The rule names the file and the line of the failure.

### 3. The rule of the motion

- The rule reads the stylesheets of the site and finds every animation and every transition that is declared.
- Every one of them must be covered by the rule of the reduced motion, either by a rule that turns it off or by a declaration that says it is not motion.
- The rule names the selector and the file of the failure.

### 4. The rules are usable by the tests and by the measurement

- Every rule is a module of `src/lib/accessibility/` that a test can read and that the measurement of M22.08 can call.
- Nothing of the rules is imported by the site: they are not part of the bundle of the browser.

## Scope

### In scope

- `src/lib/accessibility/contrast.ts` (new)
- `src/lib/accessibility/focus.ts` (new)
- `src/lib/accessibility/motion.ts` (new)
- The tests of the three rules (new)

### Out of scope

- Any change to the colours, to the focus or to the motion of the site. The fixes are M22.02, M22.03 and M22.04
- The audit with axe, which is M22.08
- Any dependency. The contrast is computed in the repository

## Dependencies

- M21 — the rules of the repository are the pattern this task follows, and the budget of the size is the measurement that runs beside them

## Files / Areas Expected To Change

- `src/lib/accessibility/` (new)
- The tests of the rules (new)

## Implementation Guidance

1. **The rules live in `src/lib/accessibility/`, not in `src/lib/performance/`.** The performance rules are about the size and the speed; these are about the contrast, the focus and the motion. A folder of its own says what it is.
2. **The contrast is computed, not taken from a library.** The relative luminance and the ratio are twenty lines, they are the same in every implementation, and the repository does not take a dependency for them.
3. **The rule of the focus reads the source the way the rule of the pictures reads it.** The rule of M21.06 reads the files of `app/` and of `src/` and says which file and which line. The rule of the focus does the same: it finds `focus:outline-none` and asks what replaces it.
4. **The rule of the motion reads the stylesheets, not the components.** The animation of a component that is written in CSS is in the stylesheet; the animation of a component that is written in the library of the animation is not, and that is the limit of the rule. The rule says so in its comment.
5. **The rules fail with the name of the failure.** The repository's rule is the same since M20.09: the script prints the name of the rule that failed and never prints a value that is private. The colours of the design system are not private.
6. **The tests are the gate, not the rules.** A rule that no test reads is a rule that nothing holds. Every rule of this task has a test that fails when the rule fails.

## Acceptance Criteria

- The contrast of two colours is computed by the repository and is the ratio of WCAG 2.2
- The rule of the contrast names the pairs of the design system that carry a text, of both themes, and fails with the name of the pair and the two numbers when one of them is under its number
- The rule of the focus fails, with the file and the line, when a focus is removed and nothing that is seen replaces it
- The rule of the motion fails, with the selector and the file, when an animation or a transition of the stylesheet is not covered by the rule of the reduced motion
- Every rule is a module of `src/lib/accessibility/` that a test reads
- The whole suite passes with the rules, and the rule of the contrast **fails** today, because the accent is 2.67 on the surface of a card — and the failure names the pair
- Nothing of the rules is imported by the site, and the build of the site does not carry them
- The lint is clean, the typecheck is clean, and the build succeeds

## Testing Requirements

- Automated: the tests of the three rules, one for the passing case and one for the failing case of each rule
- Automated: the computation of the contrast is checked against the numbers that the tool of Lighthouse wrote down — `#FF6F00` on `#FAFAFA` is 2.67 and on white it is 2.79 — so that the rule and the tool agree
- Automated: the rule of the contrast is proved, the way every rule of M21 was proved: the regression is put back on purpose, the run fails and names the rule, and the file is put back
- Manual: the rule of the focus was read against the source of the site and every place where a focus is removed is known
- The whole suite, the lint, the typecheck and the build were run after the task and they pass

## Security / Privacy Considerations

- Nothing of this task touches the data of the site. The rules read the source and the stylesheets of the repository
- The colours of the design system are not private, and the numbers of the contrast are printed with the name of the rule, the same way the size of the build is printed

## Performance / Accessibility Considerations

- This is the task that holds the accessibility of the site, and it holds it with the tests, which run on every push
- The rules are not imported by the site, so they cost the visitor nothing
- The rule of the contrast is the rule that holds the finding of M21.09, and it fails today on purpose: the fix is M22.02 and it is held by the rule that this task writes

## Definition of Done

- The three rules are in `src/lib/accessibility/` and they are read by the tests
- The rule of the contrast fails today and names the accent and the surface of a card
- The rule of the focus and the rule of the motion fail on a regression put back on purpose, and they name the file and the line
- The whole suite, the lint, the typecheck and the build pass

## Related Requirements

- PRD §71 — WCAG 2.2 AA: contrast compliance, visible focus, reduced-motion support
- PRD §107 — accessibility testing with axe, Playwright and Lighthouse
- PRD §131 — Milestone 22: axe, keyboard testing, screen reader testing, reduced-motion testing, contrast testing
- M21.09 — the finding of the contrast that this task turns into a rule
- M21.01 — the pattern of the rules that live in the repository
