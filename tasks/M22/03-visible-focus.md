# M22.03 — The Focus That Is Seen

## Objective

Make the focus of every control of the site visible to a person who uses the keyboard, and hold it with the rule of M22.01.

## Context

PRD §71 asks for a visible focus. The site has almost none of its own: the words `focus:` and `focus-visible:` appear in nine places in the components of `src/`, and the stylesheet of the site declares no rule of the focus at all. The few controls that write one do it in their own way — the palette of the commands writes `focus:outline-none focus:ring-2 focus:ring-primary/20`, and the ring of the primary colour at twenty percent over a white surface is very nearly invisible.

The rule of the focus that WCAG 2.2 asks for is two things: the focus is not removed (**2.4.7 Focus Visible**) and the indicator of the focus has a contrast of at least **3:1** against what stands behind it (**1.4.11 Non-text Contrast**).

**What already works.** The chat has a trap of the focus, gives the focus back to the element that had it when it closes, and closes with Escape. The palette takes the focus when it opens. The layout has a skip link, and it becomes visible when it is focused (`focus:not-sr-only`).

## Requirements

### 1. There is one rule of the focus, and it is seen

- The design system declares **one** rule of the focus, in one place, and every control of the site uses it.
- The rule is a `:focus-visible` outline, not a shadow and not a colour of the background, because an outline follows the form of the control and works on every surface.
- The indicator has a contrast of **3:1** against the background and against the surface, in the light theme and in the dark theme.
- The indicator is **at least 2 pixels thick** and is never entirely hidden by the element that is focused.
- The rule keeps the outline of the browser when the theme is dark, and the outline is not removed by the rule.

### 2. The controls of the site use it

- Every link, every button, every input, every select and every textarea of the site has the rule.
- The custom controls — the cards, the badges and the buttons of the library of the cards — have it as well, and the way it is written into them is the way the library allows.
- The skip link is seen when it takes the focus.
- The focus of the chat, of the palette and of the menu of the phone is seen when it moves.

### 3. The rule holds it

- The rule of the focus of M22.01 fails when a place removes the focus and nothing that is seen replaces it.
- The rule of the focus of M22.01 fails when the stylesheet declares no focus that is seen.

## Scope

### In scope

- The stylesheet of the site: `app/globals.css` and `src/components/motion/motion.css`
- The components of `src/components/` that write their own focus
- The rule of the focus of M22.01, if the way the rule is read changes

### Out of scope

- The order of the focus and the way the keyboard reaches everything, which is M22.05 and M22.06
- The colours of the focus itself, beyond the contrast of 3:1: the colour is the one of the design system
- The contrast of the text, which is M22.02

## Dependencies

- M22.01 — the rule of the focus that holds this task
- M22.02 — the colours are known before the indicator is drawn on them

## Files / Areas Expected To Change

- `app/globals.css`
- The components that write their own focus: `src/components/command-palette/CommandPaletteDialog.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Card.tsx`, `src/components/ui/Badge.tsx`
- The rule of the focus of M22.01, if it changes

## Implementation Guidance

1. **One rule, in the stylesheet, for the whole site.** The rule of the focus is a class of the design system, or a rule of the base of the stylesheet that every control inherits. A rule that is written in one component is a rule that the next component does not have.
2. **`:focus-visible` and not `:focus`.** A mouse click on a link should not draw the ring; the keyboard should. `:focus-visible` is exactly that, and it is what the browsers support today.
3. **The outline follows the element.** A ring of a colour over a surface is not seen on every surface, and it is seen over the shapes that the cards of the library draw. An outline with an offset of two pixels is seen on every one of them.
4. **The indicator is not hidden by the element.** The rule of the focus must draw the outline with an offset, so that the border of the control does not stand on it.
5. **The focus of the chat and of the palette is a focus on a surface of the site**, and it uses the same rule. The trap of the chat is already written; only the way the focus is seen is added.
6. **The rule is proved.** A focus is removed on purpose in one component, the run of the rule fails and names the file and the line, and the file is put back.

## Acceptance Criteria

- There is one rule of the focus in the stylesheet of the site, and it is a `:focus-visible` outline of at least 2 pixels
- The indicator of the focus has a contrast of at least 3:1 against the background and against the surface, in both themes
- Every link, button, input, select and textarea of the site has the rule, and the custom controls of the library of the cards have it as well
- The focus of the skip link, of the chat, of the palette and of the menu of the phone is seen
- The rule of the focus of M22.01 passes after the task and fails, with the file and the line, when a focus is removed and nothing that is seen replaces it
- The whole site was walked with the keyboard in the browser and every focused element was seen
- The lint is clean, the typecheck is clean, and the build succeeds

## Implementation Status

- **Shared indicator implemented:** `app/globals.css` has one `:focus-visible` outline, two pixels wide with a two-pixel offset. It reads `--focus-indicator`; the light and dark theme values match each theme’s primary token and reach at least 3:1 on both the background and surface.
- **Controls use the shared rule:** local focus rings and `outline-none` utilities were removed from the components and page links. The rule is global, so native and custom focusable controls inherit it.
- **Skip link fixed:** `.skip-link:focus-visible` reveals it explicitly. The old `focus:not-sr-only` utility did not win against the custom unlayered `.sr-only` rule.
- **Rule and tests:** the repository focus check has no failures; tests cover the single outline, contrast against all four theme surfaces, the skip/link-compatible global rule, and the regression where an outline is removed without a replacement.
- **Browser check:** the skip link and navigation focus were seen in light and dark mode; the mobile menu link focus was seen in dark mode. The full keyboard walk across all site controls, and direct chat and palette focus checks, are still pending. Do not mark this task complete until those manual checks and the production build pass.

## Testing Requirements

- Automated: the test of the rule of the focus passes after the task and fails with the file and the line when a focus is removed without a replacement
- Automated: the whole suite passes
- Manual: the site was walked with the keyboard only, from the skip link to the footer, and every focused element was seen on the light theme and on the dark theme
- Manual: the chat, the palette and the menu of the phone were opened with the keyboard and their focus was seen

## Security / Privacy Considerations

- Nothing of this task touches the data of the site
- The rule of the focus is a style and it carries nothing of the visitor

## Performance / Accessibility Considerations

- The rule of the focus is one declaration and it costs nothing to the visitor who does not use the keyboard
- `:focus-visible` is drawn by the browser and not by the site, so it adds nothing to the bundle
- PRD §108 says that the accessibility is not sacrificed for the visual effect: a ring around the element that has the focus is the effect that is given up

## Definition of Done

- Every control of the site has a focus that is seen
- The rule of the focus of M22.01 holds the change
- The site was walked with the keyboard and everything was seen
- The whole suite, the lint, the typecheck and the build pass

## Related Requirements

- PRD §71 — visible focus, no keyboard traps
- PRD §107 — no critical accessibility violations
- PRD §131 — keyboard testing
- M22.01 — the rule of the focus that holds this task
