# M22.05 — The Keyboard of the Navigation and of the Mobile Menu

## Objective

Make the navigation of the site and the menu of the phone usable with the keyboard alone, and free of traps.

## Context

PRD §71 asks for the keyboard navigation and for no keyboard traps.

The navigation of the site is `src/components/navigation/`: the bar with the links, the button of the theme and the button of the menu of the phone. The menu of the phone is `src/components/navigation/MobileMenu.tsx`.

**What is already there.** The bar has a skip link in the layout that jumps to the `<main>` (`app/layout.tsx`), the button of the theme has its name (`aria-label="Toggle theme"`), the button of the menu has its name (`aria-label="Toggle mobile menu"`), and the icons of the theme are hidden from the reader (`aria-hidden="true"`).

**What is missing, and was found by reading the source.** The button of the menu of the phone does not say whether the menu is open: it has no `aria-expanded`, and a reader of the screen has no way to know that the state changed. The menu does not close with the Escape key, and the focus does not move into the menu when it opens nor back to the button when it closes. The links of the menu are reachable with the keyboard, but the reader of the screen is told nothing about the menu that opened.

## Requirements

### 1. The state of the menu is announced

- The button of the menu carries `aria-expanded`, and it says whether the menu is open.
- The button carries `aria-controls` with the address of the menu.
- The menu itself is named (`aria-label`), and it is a landmark or a region that the reader can jump to.
- The icons of the button are hidden from the reader, as they are on the button of the theme.

### 2. The keyboard opens and closes the menu

- The button opens the menu with the keyboard, the same way a mouse opens it.
- **Escape closes the menu** and gives the focus back to the button.
- The focus goes **into** the menu when it opens, so that the reader of the screen and the person who uses the keyboard do not have to guess where they are.
- The focus is **trapped inside the menu** while it is open — the menu is a modal surface on a phone — and it comes back to the button when the menu closes.
- A link of the menu closes the menu when it is followed.

### 3. There is no trap

- The focus can leave every element of the site. The only place where the focus is held is a surface that is modal, and the Escape key always lets it out.
- The order of the focus follows the order of the page: the skip link, the bar, the content, the footer.
- The links of the bar are the links of the site and nothing else: the theme and the menu are buttons and they are named as buttons.

## Scope

### In scope

- `src/components/navigation/` — the bar, the button of the theme, the menu of the phone
- The link of the skip in `app/layout.tsx`, if the way of it is written changes

### Out of scope

- The chat and the palette, which are M22.06
- The names of the controls in general, which are M22.07
- The focus that is seen, which is M22.03
- The look of the menu, which does not change

## Dependencies

- M22.01 — the rules of the repository
- M22.03 — the focus that is seen, so that the focus of the menu is seen when it moves

## Files / Areas Expected To Change

- `src/components/navigation/NavigationBar.tsx`
- `src/components/navigation/MobileMenu.tsx`
- `src/components/navigation/ThemeToggle.tsx`, if the state of the theme is announced
- The tests of the navigation

## Implementation Guidance

1. **The state of the button is the state of the menu.** One piece of state decides whether the menu is open, and it is what `aria-expanded` says and what the class of the menu is. A state that is written in two places is a state that will disagree with itself.
2. **The trap of the chat is the pattern.** `src/components/aiChat/ChatPanel.tsx` already does the three things: the focus goes in, the focus is held, the focus comes back. The menu of the phone is the same surface on a smaller screen, and the code is the same shape.
3. **The Escape key always lets the focus out.** It is the key that a person who cannot see the menu presses to be sure they are back where they were.
4. **The names are the names.** The menu is "Menu" and the button is "Open the menu" and "Close the menu", or the button keeps its name and the state is what changes. **The decision that needs a person**: the name of the button of the theme and of the button of the menu is what a reader of the screen says out loud. The recommendation is that the name says the action and not the state ("Toggle theme" says the action, and it is what the site says today), and that the state of the menu is what `aria-expanded` is for.
5. **The rule of the focus is used.** The focus of the menu is seen because of M22.03, and this task does not write a focus of its own.

## Acceptance Criteria

- The button of the menu says whether the menu is open, and the menu is named
- The menu opens and closes with the keyboard, closes with Escape, and the focus goes into it and comes back to the button
- The focus is held inside the menu while it is open, and the Escape key always lets it out
- The order of the focus follows the order of the page, and the skip link is the first thing that takes it
- Every element of the site can be reached and left with the keyboard
- The names of the theme and of the menu are written down, and the owner has read them out loud
- The whole suite passes, the lint is clean, the typecheck is clean, and the build succeeds

## Testing Requirements

- Automated: the tests of the navigation read the state of the button and the attributes of the menu
- Automated: the whole suite passes
- Manual: the site was walked with the keyboard alone, on the phone and on the desktop, and every element was reached and left
- Manual: the menu of the phone was opened and closed with the keyboard only, and the focus was seen to go in and to come back
- Manual: the reader of the screen (VoiceOver on macOS or NVDA on Windows) was used to open the menu and to hear the state of the button

## Security / Privacy Considerations

- Nothing of this task touches the data of the site
- The state of the menu is a state of the page and it is not sent anywhere

## Performance / Accessibility Considerations

- The trap of the focus and the movement of the focus are a few lines of code and no cost to the visitor who does not use the keyboard
- The state of the menu is what a reader of the screen needs most: a menu that opens without saying so is a menu that a reader of the screen cannot use
- The order of the focus is the order of the page, and the order of the page is the order of the content: nothing of the content of PRD §75 is lost

## Definition of Done

- The navigation and the menu of the phone are usable with the keyboard alone
- The state of the menu is announced
- There is no trap that the Escape key does not leave
- The whole suite, the lint, the typecheck and the build pass

## Related Requirements

- PRD §71 — keyboard navigation, no keyboard traps, screen-reader labels
- PRD §107 — no critical accessibility violations
- PRD §131 — keyboard testing, screen reader testing
- PRD §75 — the core content stays accessible
- M22.03 — the focus that is seen
- M22.06 — the chat, the palette and the forms
