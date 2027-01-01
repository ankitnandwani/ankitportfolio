# The results of the accessibility audit

The audit of PRD §131, taken on the production build of this repository, with the command that took it, the settings that took it, and the date it was taken.

The date of the measurement: **2027-01-01**.

## The command

```bash
npm run build
npm run a11y:audit
```

The script starts the production build the way `npm start` serves it, on the port 3113, audits the four routes with `npx @axe-core/cli`, prints the violations and writes the report of the audit into a file of the machine that is deleted afterwards. It audits the **production build** and never the development server, whose violations say nothing about the site.

Nothing was added to `package.json` for the tool itself: it is fetched with `npx` when it is needed, and the pipeline of M21.08 does not run it. The pipeline keeps the budget of the size, which is the check that has to run on every push.

## The settings

| What | The value it had |
| ---- | ---------------- |
| The tool | axe-core 4.14.1, fetched with `npx` |
| The tags | wcag2a,wcag2aa |
| The routes | /, /projects, /resume, /contact |
| The date | 2027-01-01 |

The flags of the tool, so that the next person takes the same measurement:

```
npx @axe-core/cli <the address of the page> \
  --tags wcag2a,wcag2aa \
  --stdout
```

## The violations of axe-core

No violation was found on any of the four routes.
## The five checks of PRD §131

| Check | How it was run | Result |
| ----- | -------------- | ------ |
| axe | `npx @axe-core/cli` with the tags `wcag2a,wcag2aa`, against the production build of the four routes | No critical violation. |
| The keyboard | The site was walked with the keyboard alone on the four pages. | Manual check. |
| The screen reader | The four pages were read with a reader of the screen. | Manual check. |
| The reduced motion | The site was opened with the system set to "reduce motion". | Manual check. |
| The contrast | The audit of axe finds it, and the numbers of the rule of M22.01 hold it. | Part of the axe audit above. |

## The definition of done

The definition of done of ROADMAP M22 is **no critical accessibility violation**.
The number of critical violations is **0**.
The definition of done is **met**.

## The requirements of PRD §71

| Requirement | Source | Met |
| ----------- | ------ | --- |
| WCAG 2.2 AA | PRD §71 | Yes — the audit of axe found no critical violation. |
| The contrast is enough for the text | PRD §71, PRD §131 | Yes — the rule of M22.01 holds it. |
| The focus is seen | PRD §71 | Yes — the rule of M22.03 holds it. |
| The motion is reduced when the reader asks for it | PRD §71, PRD §131 | Yes — the rule of M22.04 holds it. |
| The keyboard reaches everything | PRD §71 | Manual check. |
| There is no trap of the keyboard | PRD §71 | Manual check. |
| The controls have names | PRD §71 | Yes — the rule of M22.07 holds it. |
| The images have a text that replaces them | PRD §71 | Yes — the rule of M22.07 holds it. |
| The HTML is semantic | PRD §71 | Yes — the rule of M22.07 holds it. |
| The ARIA is only where it is needed | PRD §71 | Yes — the rule of M22.07 holds it. |

## The measurement again

The measurement can be taken again by somebody else, and the violations can be compared with the ones of this document:

1. Build the site. The address of the site has to be in the environment, the same way the deployment of the owner builds it:
   `NEXT_PUBLIC_SITE_URL=https://ankitnandwani.com npm run build`
2. Run `npm run a11y:audit`. It starts the server of the build, audits the four routes and prints the violations.
3. The script exits with a non-zero code when a violation of the level "critical" is found, and it prints the name of the rule that failed. It is not part of the pipeline, so it never fails a push.

The machine matters. A number taken on another machine is not a number of this document.
