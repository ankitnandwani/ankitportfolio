# M22.02 — The Colours That a Text Can Be Written On

## Objective

Make every colour of the design system that carries a text readable, and hold it with the rule of M22.01.

## Context

The audit of M21.09 on 2026-12-22 found the failure of the contrast on every page of the site:

```
✗ color-contrast: Element has insufficient color contrast of 2.67
  (foreground color: #ff6f00, background color: #fafafa)
```

The orange of the design system is `#FF6F00` and it is written in `design/tokens.ts` as `tokens.colors.accent`. It reaches the cards of the projects and of the achievements as an inline colour: the title of the card, the badge of the featured work, and the labels of the challenge and of the outcome.

The numbers of the contrast, computed by the rule of M22.01:

| The colour                          | On `#FAFAFA` (the card) | On `#FFFFFF` | On `#F5F5F5` (the surface) | Large text needs 3.0, the ordinary text needs 4.5           |
| ----------------------------------- | ----------------------- | ------------ | -------------------------- | ----------------------------------------------------------- |
| `#FF6F00` (today)                   | **2.67**                | **2.79**     | **2.56**                   | It fails everywhere                                         |
| `#CC5900`                           | 4.03                    | 4.20         | 3.86                       | Enough for the large text, not for the ordinary one         |
| `#BF5300`                           | 4.52                    | 4.72         | 4.33                       | Enough for the ordinary one on the card, not on the surface |
| `#B34E00`                           | 5.02                    | 5.24         | 4.81                       | Enough for the ordinary one everywhere                      |
| `#757575` (the muted text of today) | 4.41                    | 4.62         | 4.29                       | It is under 4.5 on the card and on the surface              |

**The decision that needs a person.** The orange is the colour of the site, and the fix changes how it looks. The recommendation is that **the orange stays as it is for the borders and for the badges, and a second colour of the same family carries the text**: the look of the site changes the least, and the orange is still the colour the visitor sees on the card. The alternative is to darken the accent itself, which changes the look of every card of the site.

**The rule of M22.01 found the muted colour as well, and it is the same finding with another colour.** The grey of the design system, `#757575`, is the colour of the tags of the projects, of the role and of the company of the testimonials and of the field of study of the resume — small text, on a surface, in both themes. It is **4.23** on the surface of the light theme, **4.41** on the panel of the cards, and **4.07**, **3.62** and **3.96** in the dark theme, where the grey of the design system is not overridden at all and the dark surface is much darker than the light one. **Eight pairs of the design system do not reach the ratio that their text needs**, and they are the orange of the site and the grey of the site.

## Requirements

### 1. The colours that carry a text are readable

- Every pair of the design system that carries a text reaches **4.5**, or **3.0** when the text is large, in both themes.
- The muted text of the design system is fixed as well: `#757575` is 4.41 on the card, and it is used for the tags of the projects and of the resume, for the role of the testimonials and for the field of study of the resume.
- The rule of M22.01 holds the change: the test of the contrast passes after the task and fails when the old colour is put back. **The number that the test writes down is eight today, and it is zero after this task.**

### 2. The colour of the site stays the colour of the site

- The accent that the borders and the badges use keeps the value it has today, unless the owner decides otherwise.
- The colour that carries a text is a second value of the token, and it is used where a text is written on a light surface.
- The dark theme is not changed by accident: `#FFAB40` on `#121212` is 9.95, and it stays as it is.

### 3. The rule holds it

- The tokens of the design system carry the new value, and the components read it from there. No colour is written in a component a second time.
- The rule of the contrast of M22.01 is the one that fails when the change is taken back.

## Scope

### In scope

- `design/tokens.ts`
- The components that write the accent as a text: `src/components/projects/ProjectCard.tsx`, `src/components/achievements/AchievementCard.tsx`, `src/components/testimonials/TestimonialCard.tsx`, `src/components/resume/ResumeEducation.tsx`
- The rule of the contrast of M22.01, if the pairs of the design system change

### Out of scope

- The focus of the controls, which is M22.03
- The motion, which is M22.04
- The rest of the design system: the colours that do not carry a text are not touched
- The names of the controls, which is M22.07

## Dependencies

- M22.01 — the rule of the contrast that holds this task
- M21.09 — the finding that this task fixes

## Files / Areas Expected To Change

- `design/tokens.ts`
- The four components that write the accent as a text
- The rule of the contrast of M22.01, if the pairs change

## Implementation Guidance

1. **The colour is a token and not a value in a component.** The tokens of `design/tokens.ts` are the one place where a colour of the site is written. A component that needs the darker orange reads the new token.
2. **The two themes are separate.** The dark theme has its own orange (`#FFAB40`) and it passes. The task does not touch it.
3. **The badge that is a filled orange with a white text is a third case.** `#FF6F00` with `#FFFFFF` is 2.79, and the text on it fails as well. A badge that carries a text needs either a darker orange behind it or a different text colour on it.
4. **The look is checked in the browser.** The task changes colours, and the owner looks at the cards of the projects and of the achievements before the change is kept. The design system has a page of its own (`/design-system`), and it is where the colours are looked at.
5. **The rule is proved.** The old colour is put back on purpose, the run of the contrast fails and names the pair, and the file is put back. This is the way every rule of M21 was proved.

## Acceptance Criteria

- The rule of the contrast of M22.01 passes, and it names every pair of the design system that carries a text
- Every pair that carries a text reaches 4.5, or 3.0 for a large text, in both themes
- The accent that the borders and the badges use keeps the value it has today, unless the owner decided otherwise in writing
- The colour that carries a text is a token of the design system, and no component writes a colour of the site a second time
- The audit of the contrast of Lighthouse fails on no page any more
- The rule of the contrast fails, with the name of the pair, when the old colour is put back
- The lint is clean, the typecheck is clean, and the build succeeds, and the owner has looked at the cards in the browser

## Testing Requirements

- Automated: the test of the rule of the contrast passes after the change and fails with the name of the pair when the old colour is put back
- Automated: the whole suite passes
- Manual: the home page, the page of the projects and the page of the design system were opened in the browser, in the light theme and in the dark theme, and the cards were read
- Manual: the Lighthouse accessibility was measured again and the audit of the contrast does not fail on any page

## Security / Privacy Considerations

- Nothing of this task touches the data of the site
- The colours of the design system are not private, and the numbers of the contrast are printed with the name of the rule

## Performance / Accessibility Considerations

- This is the only task of the milestone that changes what a visitor sees, and it changes it for the better: the text of the cards can be read
- The change is a colour in a stylesheet and an inline style: it adds nothing to the bundle of the browser
- PRD §108 says that the accessibility is not sacrificed for the visual effect. Here the visual effect is what is sacrificed, and that is the right way round for a text that cannot be read

## Definition of Done

- Every text of the site can be read on the surface it stands on
- The rule of the contrast passes and holds the change
- The owner has looked at the result in the browser
- The whole suite, the lint, the typecheck and the build pass

## Related Requirements

- PRD §71 — contrast compliance
- PRD §107 — no critical accessibility violations
- PRD §131 — contrast testing
- PRD §108 — Accessibility 95+
- M22.01 — the rule of the contrast that holds this task
- M21.09 — the finding of the contrast
