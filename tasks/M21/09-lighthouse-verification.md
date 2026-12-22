# M21.09 – Run Lighthouse Against the Built Site and Check the Four Targets

## Objective

Measure the site with the tool that everybody uses to measure a site, write the four scores and the three numbers down, and say plainly which targets are met and which are not.

## Context

PRD §108 gives the targets:

```
Performance: 90+
Accessibility: 95+
Best Practices: 95+
SEO: 95+
```

and PRD §74 gives the three numbers:

```
LCP < 2.5 s, CLS < 0.1, INP < 200 ms
```

ROADMAP M21 has the same three numbers as its definition of done.

Nothing has been measured yet. The measurements of M21.01 are the size of what is sent; the numbers of Lighthouse are what the browser does with it. The two are not the same thing, and the second is the one that the definition of done of the milestone names.

**The decision that needs a person.** How Lighthouse is run.

- **The recommendation is `npx lighthouse` on demand.** Nothing is added to `package.json`; the tool is fetched when it is needed and it is not part of the repository. It needs Chrome on the machine, which the developer has.
- `@lhci/cli` as a dependency would make the check part of the pipeline. It is heavy, it brings Chrome with it, and the numbers it gives in the pipeline are the numbers of the machine of the pipeline. The decision is carried by M21.08 and it is the same decision.
- The real numbers of PRD §74 come from a real phone on a real connection. Lighthouse on a laptop is a measurement of a machine that is not a phone of the middle. **Both numbers are written down, and the truth of the targets is read on a phone.** The steps of the phone are in `TODO.md`.

## Requirements

### 1. The site is measured with the same tool, the same way, every time

- A script or a written procedure measures the **production build** of the site, the way `npm start` serves it, and not the development server.
- The measurement is made against the local production server, with the command line and the settings written down, so that the numbers can be taken again and compared.
- The routes that are measured are the home page, the page of the projects, the page of the resume and the page of the contact. They are the four a visitor lands on.
- The measurement is made twice for the home page, so that the numbers of a cold cache and of a warm one are both known.

### 2. The four scores and the three numbers are written down

- The document of the results holds the four scores of Lighthouse for every route that was measured, the three numbers of PRD §74 for the home page, the date, the version of the tool, the version of the browser and the settings.
- The document says which targets are met and which are not. A target that is not met is written down as a target that is not met, with the number that was measured and the reason that is known.
- The document holds the size of what was sent as well, so that the numbers of Lighthouse and the numbers of M21.01 can be read together.

### 3. The targets are checked, and the ones that are not met are not hidden

- The rule of the budget of M21.01 holds: the size did not go up.
- The scores of the accessibility, of the best practices and of the SEO are **not allowed to go down** because of a change of the performance. PRD §108 says it in as many words, and the milestone is allowed to trade the picture of the site against nothing.
- A score of the accessibility under 95 is a finding for M22, the milestone of the accessibility, and it is written down in `TODO.md` with the number and the page.
- A score of the SEO under 95 is a finding for this milestone, because the SEO of the site is part of the definition of done, and it is fixed by the tasks of M21.

### 4. The result is repeatable

- The procedure is written down so that a person can take the measurement again in a month and compare the numbers.
- The measurement is not part of the pipeline, and the pipeline keeps the budget of M21.08.

## Scope

### In scope

- `scripts/measureLighthouse.mts` (new) or a written procedure in `docs/`
- `docs/performance-results.md` (new)
- `docs/performance-baseline.md` (the numbers of the result added to it)
- `TODO.md` (the findings that belong to another milestone)

### Out of scope

- Every change to the site. A score that is not met is a finding, and the fix of a finding is a change of its own.
- The pass of the accessibility of PRD §131, which is M22. M21.09 writes down what it found and hands it over.
- The security audit of PRD §132, which is M23.
- The measurement on a real phone, which is the owner's and is written down in `TODO.md`.
- The pipeline, which keeps the budget of M21.08 and does not run Lighthouse.

## Dependencies

- M21.02 – the lazy loading, which is the change the numbers are about.
- M21.08 – the build and the budget in the CI, which has to be in place before the last measurement.

## Files / Areas Expected To Change

- `scripts/measureLighthouse.mts` (new)
- `docs/performance-results.md` (new)
- `docs/performance-baseline.md`
- `TODO.md`
- `package.json` (the command, if there is one)

## Implementation Guidance

1. **The measurement is against the production build.** `npm run build` and then `npm start`, and the tool is run against `http://localhost:3000`. The development server is much slower and its numbers say nothing about the site.
2. **The tool is run on demand.** `npx lighthouse` fetches the tool when it is needed. Nothing is added to `package.json`, and the repository stays the same size. The command that was used is written down, with the flags, so that the next person takes the same measurement.
3. **The flags are the same every time.** The form of the phone, the throttling of the connection and the number of runs are written down in the document of the results. A number that was taken with a different setting is not comparable with a number that was taken with another one.
4. **The four routes are measured.** The home page is the one that the definition of done of the milestone names, and the three others are the pages a visitor lands on from it.
5. **The script is a script of the machine.** It runs the tool, it reads its answer, it prints the numbers and it writes them in the document. It never fails the pipeline, because the pipeline does not run it.
6. **A target that is not met is written down as a target that is not met.** The document of the results is a report and not a certificate. The rule of the repository is the same as the one of M20.09: the script prints the name of the rule that failed and never prints a value that is private. The numbers of a Lighthouse run are not private at all.

## What the implementation changed

The task was carried out on 2026-12-22.

**The site was measured and the numbers are written down.** `docs/performance-results.md` holds the four scores and the three numbers of PRD §74 for the four routes that a visitor lands on, with the date, the version of the tool, the version of the browser and the settings that took them. The new script `scripts/measureLighthouse.mts` starts the production build, measures the four routes with `npx lighthouse`, prints the numbers and the name of every target that is not met, and it exits with a non-zero code when a target is not met. `package.json` has the command `perf:lighthouse`, and **nothing of the tool is a dependency of the repository**: it is fetched with `npx` when it is needed, and the pipeline of M21.08 does not run it.

**The targets that are met are met, and the ones that are not are not met.** The accessibility (95 and 96), the best practices (96 and 100), the SEO (100) and the CLS (0 to 0.0394) meet the targets of PRD §108 and PRD §74. **The performance score (78 to 89) and the LCP (3,022 ms to 3,660 ms, where the target is 2,500 ms) do not**, and the definition of done of the milestone is not met. The document says it plainly, with the number that was measured.

**The reason of the LCP is known.** The element of the LCP of the home page is the `<h2>` "Professional Snapshot", the main thread has 3.2 seconds of work and 135 KiB of the JavaScript of the page are never used. The server is not the reason: the answer of the document takes 10 ms. The finding is in `TODO.md`, and the fix of it is a change of its own: the task was not allowed to change the site.

**The INP is not in the numbers, and it cannot be.** A laboratory run has no real interaction to answer, so the INP cannot be measured in it; the TBT stands in its place, and it was between 199 ms and 1,277 ms against a target of 200 ms. The truth of the INP is read on a phone of the middle, and the steps of that are in `TODO.md`.

**The plan of the task was right about the measurement and wrong about one thing: the noise.** The task says that the numbers taken again on the same build are "the same to within the noise of the machine". **They are not the same: the performance score of the home page was 61, 78 and 82 in the three runs of the same code — two of them on the same build, and they differ by seventeen points — and 48 in a fourth run that was taken while the test suite was running on the same machine.** Twenty-one points of difference is more than the gap between the score of the other pages and the target of 90, so the document says that the LCP and the CLS are the numbers that can be compared between two machines and that the score of the performance has to be taken three times before it is believed.

**The SEO is 92 in a build that is made without the address of the site, and 100 in the build that is published.** The cause is known and it is in two routes: `app/robots.txt/route.ts` and `app/sitemap.xml/route.ts` read `siteConfig.url` as it is, so the placeholder of the address reaches the file of the robots and the line of the sitemap of it is not an address of the web. The audit `robots-txt` of the tool fails with _"Invalid sitemap URL"_. The rest of the site reads the address through `getSiteUrl()` of M21.06. The fix is a finding of this milestone and it is in `TODO.md`, because the SEO is part of the definition of done.

**The findings that belong to another milestone are in `TODO.md`.** The contrast of the orange of the design system fails the audit of the accessibility on every page (`#FF6F00` on `#FAFAFA` is 2.67, where 4.5 is needed): the score is not under 95, so the rule of the task is not triggered, but PRD §131 owns the contrast and M22 owns PRD §131.

**The rule of the budget of M21.01 holds after the whole milestone.** 54 measures, 54 rules, 0 failures.

**The measurement was taken four times.** The build of the local environment was measured three times, and the build that carries the address of the site was measured once, and the numbers of the four runs are in the document. The procedure to take it again is written down in the same document, and the numbers of the size and the numbers of the tool are read together in `docs/performance-baseline.md`.

## Acceptance Criteria

- The four routes are measured against the production build, with the command and the settings written down. **Met**: `scripts/measureLighthouse.mts` starts the production build on the port 3112 and measures `/`, `/projects`, `/resume` and `/contact`, and `docs/performance-results.md` holds the command, the flags and the settings
- The four scores and the three numbers of PRD §74 are written down, with the date, the version of the tool and the version of the browser. **Met**: Lighthouse 13.9.1 and Google Chrome 158.0.8127.37, on 2026-12-22. The INP is not in the table, and the document says why: a laboratory run has no interaction to answer, and the TBT stands in its place
- The document says which targets are met and which are not, with the number that was measured. **Met**: the accessibility, the best practices, the SEO and the CLS are met; the performance score and the LCP are not, with the numbers
- The scores of the accessibility, of the best practices and of the SEO are written down for every route that was measured. **Met**: the table of the document holds the four scores for the four routes
- A score of the accessibility under 95 and a score of the SEO under 95 are written down in `TODO.md` with the page and the number. **Met**: the accessibility is 95 and 96, so no route is under the target and the rule is not triggered, and the finding of the contrast that fails the audit on every page is written down for M22 all the same. The SEO is 92 on the four pages in a build that is made without the address of the site and 100 on the four pages in the build that is published, and both numbers and the cause are written down in `TODO.md`
- The rule of the budget of M21.01 holds after the whole milestone. **Met**: 54 measures, 54 rules, 0 failures
- The procedure is written down so that the measurement can be taken again and compared. **Met**: `docs/performance-results.md` holds the three steps, the flags and the note about the machine
- The existing tests pass, the lint is clean, the typecheck is clean, and the build succeeds. **Met**: 828 tests with 822 pass, 0 fail and 6 skipped; lint clean with 0 errors and the same 58 warnings; typecheck clean; the build succeeds

## Testing Requirements

- Manual: the measurement was taken against the production build, with the home page measured twice.
- Manual: the four routes and the four scores were read in the output of the tool.
- Manual: the numbers of the results were compared with the numbers of the baseline of M21.01, and the difference is written down.
- Manual: **the numbers were taken again on the same build, and they were not the same to within the noise of the machine.** The performance score of the home page was 61, 78 and 82 in the three runs of the same code, and the two runs of the same build differ by seventeen points, and it was 48 in a fourth run that was taken while the test suite was running on the same machine. The finding is written down in `docs/performance-results.md` and in `TODO.md`, and the document says which numbers can be compared between two machines and which cannot
- Manual: the measurement was taken a third time on a build that carries the address of the site, the way the deployment of the owner builds it, and the SEO of the four routes was 100 against 92 in the build without it. The cause was found in the two routes that read the address as it is
- The whole suite, the lint, the typecheck and the build were run after the milestone and they pass.

## Security / Privacy Considerations

- The measurement is made against the local server of the machine. Nothing is sent to a third party except the request that the tool makes to the site it measures.
- The tool writes its report into a file of the machine and then into a document of the repository. The document holds numbers and the names of the pages. It holds no body, no cookie, no address of a visitor and no credential.
- The measurement of the real site, on the deployment of the owner, is the same, and the tool may be run against the address of the site with the same care.
- Nothing of the output of the tool is copied into a chat or into a ticket.

## Performance / Accessibility Considerations

- This is the task that holds the milestone to its definition of done. PRD §74 and PRD §108 are the numbers, and they are written down as they were measured.
- The three numbers of PRD §74 are the hardest part. A laptop with a fast connection and a fast processor is not a phone of the middle, and the difference between the two is often a factor of three. The numbers of Lighthouse are therefore written down with the settings, and the truth of the targets is read on a phone, whose steps are in `TODO.md`.
- The scores of the accessibility and of the SEO are not allowed to go down. A site that is faster and that cannot be used is not faster.

## Definition of Done

- The four scores and the three numbers are written down, with the way they were taken.
- The targets that are met and the targets that are not met are written down.
- The findings that belong to another milestone are in `TODO.md`.
- The procedure can be taken again by somebody else.
- All the tests pass, the lint is clean, the typecheck is clean, and the build succeeds.

## Related Requirements

- PRD §74 – LCP < 2.5 s, CLS < 0.1, INP < 200 ms
- PRD §108 – Performance 90+, Accessibility 95+, Best Practices 95+, SEO 95+
- ROADMAP Milestone 21 – the definition of done of the milestone
- PRD §131, §132 – the accessibility and the security, which M22 and M23 own
- M21.01 – the measurement of the size, which the numbers are read together with
- M21.08 – the budget in the pipeline
