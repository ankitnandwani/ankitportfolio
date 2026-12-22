# M22.07 — The Names of the Controls, the Images and the Headings

## Objective

Give every control of the site a name that a reader of the screen can read out loud, and make the structure of the pages one that can be navigated without seeing them.

## Context

PRD §71 asks for semantic HTML, for ARIA only where it is needed, for alt text and for screen-reader labels.

**What is already there.** The site uses ARIA where it is needed and does not use it everywhere: forty-three `aria-label`, thirty-three `aria-hidden`, seventeen `aria-live`, thirteen `aria-labelledby`, six `aria-describedby`. The icons of the theme are hidden from the reader. The layout has `lang="en"`, a `<main>` with an address and a `<nav>` in the bar.

**What is missing, and was found by reading the source.** The site builds three of its controls on the library of the cards — `src/components/ui/Card.tsx`, `src/components/ui/Badge.tsx` and `src/components/ui/Button.tsx` — and the wrapper of each of them is a `<div>` with a class of the library. A `<div>` with a click handler is not a button to a reader of the screen and not a button to the keyboard: it has no name, no role and no way to be reached with the keyboard.

**The images.** The site has no picture in a page today: there is no `<img>` and no `next/image` in a page, and the rule of the pictures of M21.06 says so. The picture of the social networks (`public/og-image.png`) is not shown to a visitor; it is fetched by a crawler of a social network. **The rule of the text that replaces a picture is therefore written for the first picture that comes**, the same way the rule of the pictures of M21.06 was written before the first picture was added.

**The headings.** The pages are made of sections with a title each, and the order of the headings is the order of the page. A page whose headings skip a level is a page whose outline is wrong for a reader who navigates by the headings.

## Requirements

### 1. Every control has a name and a role

- Every control that does something is a `<button>`, a `<a>` or an `<input>`, and not a `<div>` with a click handler.
- The controls of the library of the cards keep their look and become real elements: the wrapper is a button where the visitor clicks, and the name of the button says what it does.
- A control with no name of its own gets one, and the name is what a person would say out loud: "Open the chat", "Filter by skill", "Read the project".
- A control that is only there to be looked at is hidden from the reader (`aria-hidden="true"`), and it carries no name.

### 2. The ARIA is only where it is needed

- The HTML carries the meaning by itself wherever it can: a heading is a heading, a list is a list, a button is a button.
- The ARIA is written where the HTML cannot say it, and nowhere else.
- Every `aria-labelledby` and every `aria-describedby` points at an element that exists. **A tie that points at nothing is worse than no tie**, because a reader of the screen reads nothing at all.

### 3. The structure of the pages is right

- Every page has exactly one `<h1>`, and the headings of the page descend without skipping a level.
- The landmarks of the page — the navigation, the main content, the footer — are named, and the reader can jump from one to the other.
- The pages have a title that says what the page is, and the title of the page is the one that a reader of the screen hears in the list of the pages.

### 4. The pictures have a text that replaces them

- The rule is written down for the pictures that come: a picture that carries a meaning has a text that says it, and a picture that does not is hidden from the reader.
- The rule is held by a test of the repository, the same way the rule of the pictures of M21.06 is held.

## Scope

### In scope

- `src/components/ui/Card.tsx`, `src/components/ui/Badge.tsx`, `src/components/ui/Button.tsx`
- The components of `src/components/` whose wrapper is a `<div>` with a click handler
- The headings of the pages of `app/`
- The rule of the pictures of `src/lib/performance/imageRules.ts`, or a new rule of the same kind in `src/lib/accessibility/`

### Out of scope

- The chat, the palette and the form, which are M22.06
- The navigation and the menu of the phone, which are M22.05
- The colours and the focus, which are M22.02 and M22.03
- The text of the site, which does not change: the task gives the controls names, it does not write the copy of the site

## Dependencies

- M22.01 — the rules of the repository
- M21.06 — the rule of the pictures, which this task extends with the text that replaces them

## Files / Areas Expected To Change

- `src/components/ui/`
- The components whose wrapper is a `<div>` with a click handler
- `app/` — the headings of the pages
- The rule of the pictures, or a new rule of the accessibility

## Implementation Guidance

1. **A `<div>` with a click handler is the defect to find.** It is not focusable, it is not announced, and the keyboard never reaches it. The search is simple: every `onClick` on a `<div>` is a candidate, and every one of them becomes a `<button>` or an `<a>`.
2. **The library of the cards keeps its look.** The wrapper of the card is a `<button>` with the class of the library, and the card still tilts and still looks the same. The element changes, the design does not.
3. **The name is what a person says.** "Open the chat" and not "button", "Filter by skill" and not "toggle". The owner reads the names out loud at the end of the task: a name that sounds wrong when it is said is a name that is wrong.
4. **The rule of the pictures is extended, not replaced.** M21.06 wrote the rule that a picture has its sizes and that a raw `<img>` is not allowed; the text that replaces the picture is added to the same family of rules.
5. **The headings are read, not computed.** The outline of every page is read as a reader would read it, and the levels are corrected where they skip. The rule of the headings can be a test that reads the source of `app/`.

## Acceptance Criteria

- Every control that does something is a real element with a role, and every one of them has a name
- Every `aria-labelledby` and every `aria-describedby` of the site points at an element that exists
- Every page has one `<h1>` and its headings descend without skipping a level
- The landmarks of every page are named
- The rule of the pictures holds a text for every picture that carries a meaning, and the rule fails when a picture is added without one
- The owner has read the names of the controls out loud and has written down the ones that were wrong
- The whole suite passes, the lint is clean, the typecheck is clean, and the build succeeds

## Testing Requirements

- Automated: the test that finds every `<div>` with a click handler and fails when there is one, the test that reads the headings of the pages, and the test that reads every tie of the ARIA and checks that the element it points at exists
- Automated: the whole suite passes
- Manual: the site was read with the reader of the screen from the top to the bottom of the home page, and every control that was reached said what it does
- Manual: the outline of the headings of every page was read as a list, the way a reader who navigates by the headings reads it

## Security / Privacy Considerations

- Nothing of this task touches the data of the site
- A name of a control is a name and nothing else: no value that a visitor wrote is put in a name, and the names of the site are the names of the site

## Performance / Accessibility Considerations

- The elements change, the design does not: the look of the site is the same
- A `<button>` is a lighter element than a `<div>` with a handler, so the change costs nothing
- PRD §108: the accessibility is not sacrificed for the visual effect. Here nothing is given up at all

## Definition of Done

- Every control of the site has a role and a name
- The structure of every page is right and the landmarks are named
- The rule of the pictures holds the text that replaces a picture
- The whole suite, the lint, the typecheck and the build pass

## Related Requirements

- PRD §71 — semantic HTML, ARIA only where required, alt text, screen-reader labels
- PRD §107 — no critical accessibility violations
- PRD §131 — screen reader testing
- M21.06 — the rule of the pictures, which this task extends
- M22.01 — the rules of the repository
