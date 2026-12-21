# M21.08 – Put the Build and the Budget in the CI

## Objective

Let the pipeline build the site and check its size, so that a change that breaks the build or that makes the site heavier is caught before it is published.

## Context

`.github/workflows/ci.yml` runs three steps:

```yaml
- name: Lint
  run: npm run lint
- name: Typecheck
  run: npm run typecheck
- name: Tests
  run: npm test
```

There is **no `npm run build`**. A configuration that breaks the build — a `next.config.ts` that does not compile, a component that does not render on the server, an import that only the bundler finds — passes the whole pipeline and fails on the deployment.

This was found by the verification of M20.09 and it is written down in `TODO.md`. M21 is the milestone that has the budget of the build of M21.01, and the build is what the budget reads. So the build and the budget belong in the pipeline together, and this task is where they go in.

**The decision that needs a person.** How Lighthouse is run in the pipeline.

- `@lhci/cli` as a dependency of the repository would make the check of the four scores part of the pipeline. It is a heavy dependency, it brings Chrome with it, and the numbers it gives in the pipeline are the numbers of the machine of the pipeline and not the numbers of a phone.
- `npx lighthouse` runs it on demand and adds nothing to `package.json`. It needs Chrome on the machine, which the developer has and the CI runner of GitHub does not have by default.
- **The recommendation is `npx lighthouse` on demand**, run by the owner and by M21.09, and only the **budget of the size of the build** in the pipeline. The pipeline stays fast, the repository stays small, and the check that has to run on every push — the size of what is sent — is in the pipeline.

## Requirements

### 1. The CI builds the site

- The workflow gains a step that runs `npm run build`.
- The step runs after the tests and before the budget, because the budget reads the build.
- The step is not allowed to be optional. A pipeline that does not build is a pipeline that does not know whether the site works.

### 2. The CI checks the budget of the size

- The workflow gains a step that runs `npm run perf:budget`, which exits with a non-zero code when a measure is over its ceiling.
- The budget that the pipeline checks is the one of M21.01 and is the same one the developer checks on the machine.

### 3. The pipeline stays quick and free

- No new dependency is added to the repository for the pipeline.
- The pipeline does not run Lighthouse, and no Chrome is installed on the runner.
- The cache of the dependencies of npm is kept, the way it is today, so that the pipeline is not slower than it was.

### 4. The pipeline still catches what it caught

- The lint, the typecheck and the tests keep running exactly as they run today, in the same order, and they still fail the pipeline when they fail.
- The order of the steps is: install, lint, typecheck, tests, build, budget. The cheap things fail first.

## Scope

### In scope

- `.github/workflows/ci.yml`
- `package.json` (the command `perf:budget`, if it is not there already)
- The documentation of the pipeline, if there is one that says what the pipeline runs

### Out of scope

- The running of the site in the pipeline, a preview that the owner can click, or any deployment that the pipeline makes. The deployment is the platform and the owner's.
- Lighthouse in the pipeline, which is the decision above.
- Any other step of the pipeline, such as the audit of the dependencies, which is the subject of M23.
- The configuration of the deployment on Vercel.

## Dependencies

- M21.01 – the budget that the pipeline checks.
- M21.04, M21.05, M21.06, M21.07 – the tasks that change the size, so that the budget of the pipeline is the budget of the site as it is after them.

## Files / Areas Expected To Change

- `.github/workflows/ci.yml`
- `package.json`

## Implementation Guidance

1. **The step of the build is three lines.** `run: npm run build` with the step named `Build`. It is the step that was missing, and it is the reason the configuration of M20.01 and of M21.07 could have broken without the pipeline saying anything.
2. **The budget comes after the build.** The script of M21.01 reads `.next/`, so it needs the build that has just been made. When the build fails, the step of the budget does not run, and the pipeline stops on the build.
3. **The budget is the same on the machine and in the pipeline.** One file of numbers, one script, one command. A budget that is written in the workflow is a budget that is different from the one the developer checks, and the developer is the one who breaks it.
4. **The free tier is respected.** The runner of GitHub Actions is free for the repositories of a person, and the minutes of it are limited. The build of a Next.js site takes about a minute. The budget adds seconds. Lighthouse would add minutes and a Chrome, and that is the reason the recommendation leaves it out.
5. **The step of the build catches what the tests cannot.** The test runner cannot load a route of the framework, because the routes import their modules with the `@/` alias. A route that does not compile is caught by the build and by nothing else. This is the same reason the verification scripts of M19 and M20 exist.

## What the implementation changed

The task was carried out on 2026-12-21.

**The pipeline builds the site and checks the budget of the size.** The workflow of `.github/workflows/ci.yml` runs six steps now, in this order: install, lint, typecheck, tests, build, performance budget. The build comes after the tests and before the budget, because the budget reads the build that has just been made, and when the build fails the step of the budget does not run.

**The build of the pipeline needed a solution that the plan of the task did not have.** `src/lib/env.ts` stops the code when a variable of the environment is missing, and the build loads it through the routes of the API. The pipeline has no secrets, so **`npm run build` failed on it**. The variables of the environment have to be there for the build, and they do not have to be right: the pages are written without the secrets and the routes of the API read them when they answer. The step of the build therefore copies the placeholders of `.env.example` over `.env.local` before it builds, and the deployment keeps the real ones.

**The plan of the task was wrong about one line of the example file.** `EMAIL_REPLY_TO=` is empty in `.env.example`, and the schema of `src/lib/env.ts` wanted an address of the email, so the build of the pipeline stopped on it with _"Missing or invalid environment variable(s): EMAIL_REPLY_TO"_. The fix is not a value in the workflow but the rule of the repository: **a variable that is empty is a variable that has not been filled in**, which is the convention of dotenv and the rule the analytics of M19 already follow, where a placeholder is not a credential. Every optional variable of the schema follows that rule now, and the variables that must be there are still required.

**The build of the pipeline found a second thing, and it was a bigger one.** The client of Supabase was made when `src/lib/supabase.ts` was loaded, and the library of Supabase refuses an address that cannot be reached, so the build stopped with _"Invalid supabaseUrl: Must be a valid HTTP or HTTPS URL"_. The rule of the repository already had the answer, because the client of Gemini is made when it is used and not when its module is loaded, and because the module of the knowledge loads the client of Supabase on demand. The client of Supabase is made the same way now: the pages do not talk to Supabase, and the routes that do read the client when they answer.

**The three variables of the build of Sentry are empty in the example file.** They are read as they are by the build, without the rule that a placeholder is not a credential, so a build with `SENTRY_ORG=your_sentry_org` tried to create a release in a project that does not exist and wrote a 404 in the log. A build without them uploads nothing, which is what a build without the key of the project should do.

**The budget of the pipeline is the budget of the developer.** The step runs `npm run perf:budget`, which is the same script and the same file of numbers that the developer runs on the machine. A budget that is written in the workflow is a budget that is different from the one the developer breaks.

**Lighthouse stays out of the pipeline.** The decision of the task is `npx lighthouse` on demand, run by the owner and by M21.09, and only the budget of the size in the pipeline: the runner of GitHub Actions has no Chrome, the minutes of the free tier are limited, and the numbers of the runner are not the numbers of a phone.

**Nothing was added to the repository for the pipeline.** No dependency, no Chrome, no secret, no token and no DSN. The workflow holds the same commands that the developer runs.

**It was run the way the pipeline runs it.** A clean copy of the repository was made, the dependencies were installed with `npm ci`, and the six steps were run in the order of the workflow. The build and the budget passed. The build was broken on purpose and the pipeline stopped on it, and the budget was broken on purpose and it named the rule that was broken.

**The files that changed, and the ones that did not.** `.github/workflows/ci.yml` and `README.md` are the ones of the plan. The build of the pipeline needed three more, and they are the reason the task was not only a change of the workflow: `src/lib/env.ts` (the rule of the empty value), `src/lib/supabase.ts` (the client that is made when it is used) and `.env.example` (the three variables of the build of Sentry). The five places that read the client of Supabase were changed with it: `src/lib/knowledge/retrieval.ts`, `src/lib/knowledge/ingestion.ts`, `src/lib/knowledge/retrievalLive.test.mts`, `scripts/embed-knowledge.mts` and `scripts/ingest-knowledge.mts`. `src/lib/ai/orchestration.ts` already asked for the client through the helper, so it did not change. **`package.json` did not change at all**, and neither did the lock file.

## Acceptance Criteria

- The pipeline runs the build, and the pipeline fails when the build fails. **Met**: the step of the build runs `npm run build` and nothing catches its failure, so the pipeline stops on it. It was proved: a `throw` at the top of `app/page.tsx` passed the lint and the typecheck and stopped the build with the exit code 1
- The pipeline runs the budget, and the pipeline fails when a measure is over its ceiling. **Met**: the step of the budget runs `npm run perf:budget`, which exits with 1 when a rule is not met, and the rule of the cache, of the pictures and of the preloads of the fonts are part of it. It was proved: the ceiling of the first load of the home page was put at 1,000,000 bytes and the step exited with 1 and named the rule
- The lint, the typecheck and the tests keep running, in the same order, and they still fail the pipeline. **Met**: the three steps are the ones that were there, in the same order and with the same commands
- No dependency was added for the pipeline, and no Chrome is installed on the runner. **Met**: `package.json` did not change, and the workflow installs nothing but the dependencies of npm
- The order of the steps is install, lint, typecheck, tests, build, budget. **Met**: the workflow runs exactly these six steps in this order, and the file was parsed to check it
- The budget that the pipeline checks is the budget of M21.01 and is in the same file as the one the developer checks. **Met**: the step runs `npm run perf:budget`, and the numbers are in `src/lib/performance/budgets.ts`
- The workflow is valid YAML and the steps are named the way the others are named. **Met**: the workflow is valid YAML, and the steps are named `Lint`, `Typecheck`, `Tests`, `Build` and `Performance budget`

## Testing Requirements

- Manual: the workflow was read line by line and every step was checked against the commands of `package.json`, and the file was parsed to make sure it is valid YAML and that the six steps are in the order of the task
- Manual: **the pipeline was run the way it runs, on a clean copy of the repository.** The copy was made with `git worktree`, the dependencies were installed with `npm ci`, and the six steps were run one after the other in the order of the workflow. The build and the budget passed. The runner of GitHub Actions is not a machine of this one, so the pipeline itself was not run on GitHub by this task
- Manual: the budget was broken on purpose — the ceiling of the first load of the home page was put at 1,000,000 bytes — and the step of the budget exited with 1 and named the rule: `first-load-js:home: 1.25 MB (1312555 bytes) — the ceiling is 976.6 kB (1000000 bytes)`. The file was put back and the run passed again with 54 rules and 0 failures
- Manual: a change that breaks the build was made on purpose — a `throw` at the top of `app/page.tsx`, which the lint and the typecheck do not see — and the lint passed, the typecheck passed, and the step of the build exited with 1 and said _"Failed to collect page data for /"_. The change was undone and the build passed again
- Automated: the tests of `src/lib/env.test.mts` hold the rule of the empty value and the example file as the environment of the pipeline, and the tests of `src/lib/supabase.test.mts` hold the rule of the client that is made when it is used

## Security / Privacy Considerations

- The pipeline holds the same secrets as it holds today, and the task adds none. No token, no key and no DSN is put in the workflow.
- The build of the pipeline sends the source maps to Sentry only when the token of the build is in the environment of the deployment, and that is the configuration of the owner. The task does not put a token in the workflow.
- The budget prints numbers and the names of the chunks. It prints nothing that is private.

## Performance / Accessibility Considerations

- The pipeline is a little longer and it is still under the minutes that the free tier gives.
- The budget that runs on every push is the check that keeps the site fast, and it is much cheaper than the check of the scores of Lighthouse.

## Definition of Done

- The pipeline builds the site and checks the budget.
- The pipeline still runs the lint, the typecheck and the tests, and it still fails when they fail.
- No dependency was added and no browser is installed on the runner.
- The workflow is valid and was run on a branch.
- The decision about Lighthouse is written in `DECISIONS.md`.

## Related Requirements

- ROADMAP Milestone 21 – the measurement of the performance
- PRD §130 – Lighthouse and the bundle analysis
- TODO (M20.09) – the CI does not build the site
- DECISIONS – the free tier and the minimal infrastructure
- M21.01 – the budget that the pipeline checks
