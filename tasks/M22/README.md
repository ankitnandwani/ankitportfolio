# M22 – Accessibility

This milestone makes the site usable by everyone who lands on it: with a keyboard, with a screen reader, with reduced motion, and with a phone in the sun. It changes nothing of what the site says and nothing of how it looks. It changes who can use it.

The target is PRD §71:

```
WCAG 2.2 AA
```

and the requirement is PRD §131:

```
Run:
- axe
- keyboard testing
- screen reader testing
- reduced-motion testing
- contrast testing
```

The definition of done of the milestone (ROADMAP M22): **no critical accessibility violations**. PRD §108 asks for an accessibility score of **95+**, and the measurement of M21.09 on 2026-12-22 gave **95 on `/projects` and 96 on the other three pages**: the score is met today, and it is not allowed to go down.

**The finding that starts the milestone.** The audit of the contrast fails on every page of the site: the orange of the design system, `#FF6F00`, on the `#FAFAFA` of a card is a contrast of **2.67**, and on white it is **2.79**, where a text of that size needs **4.5** and a large text needs **3.0**. The site is written with the accent in `design/tokens.ts` and it reaches the cards of the projects and of the achievements as an inline colour. The numbers of every colour that can be the text of a card are written down in M22.02.

**What is already there.** The milestone does not start from nothing: the layout has a skip link, `lang="en"` and a `<main>`; the chat has a trap of the focus, gives the focus back to the element that had it, closes with Escape and carries `role="dialog"`, `role="log"` and `aria-live`; the command palette takes the focus when it opens and closes with Escape; there are forty-three `aria-label`, thirty-three `aria-hidden` and seventeen `aria-live` in the components; the motion of the layout honours the reduced motion in part. What is missing is written down task by task.

## Execution Order

| Order | Task                                                            | Depends On                                     | Parallel           |
| ----- | --------------------------------------------------------------- | ---------------------------------------------- | ------------------ |
| 1     | M22.01 – Put the rules of the accessibility in the repository   | M21                                            | Done (2026-12-22)  |
| 2     | M22.02 – The colours that a text can be written on              | M22.01                                         | Done (2026-12-26)  |
| 3     | M22.03 – The focus that is seen                                 | M22.01, M22.02                                | In progress        |
| 4     | M22.04 – The reduced motion, everywhere                         | M22.01                                         | –                  |
| 5     | M22.05 – The keyboard of the navigation and of the mobile menu  | M22.01                                         | Parallel with 6, 7 |
| 6     | M22.06 – The keyboard of the chat, of the palette and of forms  | M22.01                                         | Parallel with 5, 7 |
| 7     | M22.07 – The names of the controls, the images and the headings | M22.01                                         | Parallel with 5, 6 |
| 8     | M22.08 – The audit with axe and with a screen reader            | M22.02, M22.03, M22.04, M22.05, M22.06, M22.07 | –                  |

**M22.01 is done (2026-12-22), and it changed the scope of M22.02.** The three rules are in `src/lib/accessibility/`, and the tests read them. The rule of the contrast agrees with the tool of Lighthouse to the second decimal, and it found **eight** pairs of the design system that do not reach the ratio that their text needs: the orange of the site, and **the muted text of the site**, which is too faint in the light theme on the surface and in the dark theme everywhere. The rule of the focus found **thirteen** failures, and the story of all of them is one thing: **the theme of Tailwind knows two colours of the site, and the components ask for rings of a colour that it does not know**, so the class of the ring is not generated. The rule of the motion found that the stylesheets of the site are right and that **twenty-seven components animate without asking the system**.

**M22.03 is implemented, and its automated checks pass.** One `:focus-visible` rule in `app/globals.css` draws a two-pixel offset outline. It uses the primary colour of each theme: `#0D47A1` in light mode and `#90CAF9` in dark mode, each above 3:1 on both theme surfaces. Component-level rings and outline removals have been removed, so controls use the shared rule. The skip link now has an explicit reveal style because the custom `.sr-only` rule overrode its previous Tailwind visibility utility. The focus rule reports no site failures, and its tests reject a missing focus rule and test each theme’s contrast. **The full keyboard walk across the site, chat and palette remains to be completed**; the browser check did verify the skip link and navigation in both themes and the mobile menu links in dark mode.

**M22.01 comes first because every other task is judged against the rules it writes.** The rules are held by the tests of the repository, the same way the rules of the size, of the fonts, of the pictures and of the cache are held by the tests of M21: the rule of the contrast is a computation, the rule of the focus reads the source, and the rule of the motion reads the stylesheet. **M22.02, M22.03 and M22.04 are the three fixes that the rules hold**, and they touch three different sets of files, so they may be worked on in parallel once M22.01 is done. **M22.05, M22.06 and M22.07 are three surfaces of the same site**, and they may also be worked on in parallel. **M22.08 is the last one**, because it measures what the seven tasks before it changed.

## Traceability Table

| Requirement                                               | Source                | Task                   | Status                                                                                       |
| --------------------------------------------------------- | --------------------- | ---------------------- | -------------------------------------------------------------------------------------------- |
| WCAG 2.2 AA                                               | PRD §71               | M22.01 – M22.08        | Covered                                                                                      |
| The contrast is enough for the text                       | PRD §71, PRD §131     | M22.01, M22.02         | Covered — the rule is a computation and the finding of M21.09 is the first fix               |
| The focus is seen                                         | PRD §71               | M22.01, M22.03         | Covered                                                                                      |
| The motion is reduced when the reader asks for it         | PRD §71, PRD §131     | M22.01, M22.04         | Covered — the full pass of PRD §131 belongs to this milestone                                |
| The keyboard reaches everything                           | PRD §71               | M22.05, M22.06         | Covered                                                                                      |
| There is no trap of the keyboard                          | PRD §71               | M22.06                 | Covered                                                                                      |
| The controls have names                                   | PRD §71               | M22.07                 | Covered                                                                                      |
| The images have a text that replaces them                 | PRD §71               | M22.07                 | Covered — the site has no picture in a page today, so the rule is written for the next one   |
| The HTML is semantic                                      | PRD §71               | M22.07                 | Covered                                                                                      |
| The ARIA is only where it is needed                       | PRD §71               | M22.07                 | Covered                                                                                      |
| The chat is accessible                                    | PRD §71               | M22.06                 | Covered — the trap and the focus exist already, the names and the announcements are the work |
| axe runs                                                  | PRD §107, PRD §131    | M22.08                 | Covered — the audit runs on demand, with the same decision as the Lighthouse of M21.09       |
| The keyboard is tested                                    | PRD §131              | M22.05, M22.06, M22.08 | Covered                                                                                      |
| The screen reader is tested                               | PRD §131              | M22.08                 | Covered                                                                                      |
| The reduced motion is tested                              | PRD §131              | M22.04, M22.08         | Covered                                                                                      |
| The contrast is tested                                    | PRD §131              | M22.01, M22.02, M22.08 | Covered                                                                                      |
| No critical accessibility violation                       | PRD §107, ROADMAP M22 | M22.08                 | Covered                                                                                      |
| The accessibility score is 95 or more                     | PRD §108              | M22.08                 | Covered — it is 95 and 96 today, and it is not allowed to go down                            |
| The accessibility is not sacrificed for the visual effect | PRD §108              | M22.01, M22.02, M22.03 | Covered — the rules hold the contrast and the focus, the two things that are given up first  |
| The Lighthouse accessibility stays 95 or more             | PRD §108              | M22.08                 | Covered                                                                                      |
| The performance is not sacrificed for the accessibility   | PRD §108              | M22.02, M22.03, M22.04 | Covered — the rules of this milestone read the source and not the size of the build          |

## What the repository holds after M22.02

- **The colour of the site is still the colour of the site.** The orange of the borders and of the badges is `#FF6F00`, and the orange that carries a text is `#B34E00`, a second value of the token `accentText` of the same family. The look of the site changes the least, the way the decision of the plan recommends it
- **The muted text of the site is a text that can be read.** The grey of the tags of the projects, of the role of the testimonials and of the field of study of the resume is `#6B6B6B` in the light theme, and the dark theme has a grey of its own now, `#8A8A8A`, which it never had
- **The badge of the design system writes the colour of its text with a rule.** The badge can paint any colour of the design system, and the text that is written on it is the one of the two colours of the theme that can be read on it. The rule of `readableOn` is in `design/contrast.ts`, the components use it and the rule of the contrast holds it
- **The rule of the contrast passes.** The thirty-eight pairs of the design system — the text, the muted text, the accent text and the primary on the three surfaces of the two themes, and the badge of every colour of the design system — reach the ratio that their text needs. The smallest of them is 4.81
- **The rule of the contrast agrees with the tool on every number and not only on the two of the orange.** The ratio is written down with the third decimal cut off, the way the tool of Lighthouse writes it: the grey of the site on the surface is 4.22 in both, and it was 4.23 in the rule
- **A colour of the design system is not written in a component a second time.** The rule of `literals.ts` reads the source of the site and fails when the orange or the grey of the site is written as a value. Fourteen places wrote one before the task, and none does now
- **The audit of the contrast of Lighthouse passes on the six pages of the site**, and the score of the accessibility went from 95 and 96 to 96 and 100
- 18 tests added. The whole suite: 876 tests with 870 pass, 0 fail and 6 skipped; lint clean with 0 errors and the same 58 warnings; typecheck clean; the build succeeds; the budget of the size holds with 54 measures, 54 rules and 0 failures

## What the repository holds after M22.01

- **The rules of the accessibility are in the repository.** `src/lib/accessibility/` holds the rule of the contrast, the rule of the focus and the rule of the motion, and the reading of the source that the two rules of the source share
- **The rule of the contrast is a computation.** The ratio of WCAG 2.2 is computed in the repository and it agrees with the tool of Lighthouse to the second decimal: the orange of the site on the panel of the cards is 2.67 in both
- **The rule of the focus reads the site.** It finds the thirteen failures of the focus of today, and the story of all of them is that the theme of Tailwind knows two colours and the components ask for rings of a third one
- **The rule of the motion reads the site.** It finds that the stylesheets honour the reduced motion and that twenty-seven components animate without asking the system
- **The state of the site is written down in the tests.** The suite is green, and the numbers of the failures of today are what the tasks that follow change
- 30 tests added. The whole suite: 858 tests with 852 pass, 0 fail and 6 skipped; lint clean with 0 errors and the same 58 warnings; typecheck clean; the build succeeds; the budget of the size holds with 54 measures, 54 rules and 0 failures

## What the repository holds after M22

- **The rules of the accessibility are in the repository.** They are in `src/lib/accessibility/`, where the tests read them, and the measurement of M22.08 uses them as they are. The contrast is a computation, the focus and the motion are read from the source
- **The rules are held by the tests, and not only by a report.** A colour that cannot carry a text, a focus that is removed without a replacement and an animation that is not covered by the reduced motion fail the test suite, the same way the size of the build fails it
- **The finding of the contrast of M21.09 is fixed.** The orange of the design system is darkened where it is written as a text, and the rule holds the change
- **Every control of the site has a seen focus, a name and a way to be reached with the keyboard**
- **The reduced motion is honoured everywhere**, and not in the three selectors that honoured it until now
- **The audit is a script and a report.** `npm run a11y:audit` runs axe against the four pages of the production build, and the report of the milestone is in `docs/accessibility-results.md`

## Decisions that need a person

1. **The colour of the accent where it is written as a text.** The orange `#FF6F00` is the colour of the site and it cannot be read on the light surface. The numbers of every option are written down in M22.02: `#CC5900` reaches 4.03 on the `#FAFAFA` of a card, which is enough for a large text and not for a small one; `#BF5300` reaches 4.52, which is 4.33 on the `#F5F5F5` of a surface; `#B34E00` reaches 5.02 and 4.81 and passes everywhere. The orange can also stay as it is for the borders and for the badges, and only the text be written in the darker colour, which keeps the look of the site and changes the least. **The recommendation is the last one**: the colour of the site stays, and the colour that carries a text is a second colour of the same family. **It was implemented on 2026-12-26, in M22.02, and the owner may still decide otherwise**: the change of it is one value of the token `accentText`, and the rule of the contrast holds either way
2. **Whether the audit of axe runs in the pipeline.** PRD §107 names axe, Playwright and Lighthouse. **The recommendation is the same decision as M21.08**: the audit runs on demand, nothing is added to `package.json`, and the pipeline keeps the budget of the size. The runner of GitHub Actions has no Chrome, the minutes of the free tier are limited, and the audit needs a browser. The checks that can be held without a browser are the rules of M22.01, and they are in the pipeline through the tests. The owner decides whether the audit of axe joins the pipeline as well.
3. **Whether Playwright is added.** PRD §107 names it. **The recommendation is not to add it**: it brings a browser of its own, the repository has no browser in its tests, and the checks of the keyboard that can be automated without it are the rules of M22.01 and the audit of M22.08. The owner decides.

## Risks and ambiguities

- **The contrast is the only finding that changes the look of the site.** Every other task of the milestone adds something that is seen by a screen reader or by a keyboard and not by a visitor with a mouse and a fast machine. The owner looks at the colours of M22.02 before they are changed.
- **The rules of the focus and of the motion read the source.** They are as good as the way the site is written: a component that writes its focus in a way the rule does not know is not caught. The rule reads the patterns that the site uses and fails when one of them is used without the replacement, and the audit of M22.08 catches what the rule does not.
- **The score of Lighthouse is the number of a machine.** It was 95 and 96 on the four pages on 2026-12-22, and the score of the accessibility is more stable than the score of the performance, but it is not a number that is the same everywhere. The report of M22.08 holds the settings and the date, the same way the report of M21.09 does.
- **The screen reader pass is a person.** The reader of the screen is the one who decides whether a name is the right name. The task of M22.08 writes down what was heard and what was not understood, and the owner is the one who reads the words of the site.
