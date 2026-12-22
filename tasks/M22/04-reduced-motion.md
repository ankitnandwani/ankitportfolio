# M22.04 — The Reduced Motion, Everywhere

## Objective

Honour the reader who asks the operating system for less motion, on every part of the site and not only on the three that honour it today.

## Context

PRD §71 asks for the reduced motion, and PRD §131 asks for the reduced motion to be tested.

The site honours it in part. `app/globals.css` has one rule of the reduced motion, and it covers three things:

```css
@media (prefers-reduced-motion: reduce) {
  .page-fade-in,
  .mobile-menu {
    animation: none;
  }

  .chat-launcher,
  .chat-launcher-icon,
  .social-link {
    transition: none;
  }
}
```

and `src/components/motion/motion.css` has a second one. Everything else moves: the cards of the projects tilt with the library of the cards, the sections of the home page fade in, the menu of the phone slides, the chat answers with a typing indicator that has three dots that move, the palette opens with a movement.

M21.03 moved the motion of the layout and of the components from the library of the animation to CSS, and it wrote in the traceability table of `tasks/M21/README.md` that "the full pass of PRD §131 belongs to M22". **This is that pass.**

**What does not move when the reader asks for it.** The _movement_ is not the same as the _state_. A card that is on one side when the reader moves the pointer and on the other side when the reader does not is still a card with two states, and the reader must be able to reach both of them with the keyboard. The reduced motion turns the movement off; it does not remove the states, and the rule of the contrast of M22.02 does not change because of it.

## Requirements

### 1. Every motion of the site is covered

- Every animation and every transition that the stylesheets of the site declare is turned off under `prefers-reduced-motion: reduce`, or it is declared as not being motion.
- The library of the cards (the tilt of the cards of the projects and of the achievements) does not move when the reader asks for it. The library reads the media query of the system; the way of asking it is written down in the task.
- The library of the animation, where it is still used, reads the same question through `useReducedMotion`.

### 2. The state of the thing stays

- The card that is on one side when the pointer is on it is on the same side when the pointer leaves it, with no movement between the two.
- The typing indicator of the chat still shows that the model is writing, without the dots that move.
- The menu of the phone still opens and closes, without the slide.

### 3. The rule holds it

- The rule of the motion of M22.01 fails, with the selector and the file, when an animation or a transition of the stylesheet is not covered.
- The rule of the motion of M22.01 fails when a component of the library of the animation is used without the question that is asked of the system.

## Scope

### In scope

- `app/globals.css`
- `src/components/motion/motion.css`
- The components that use the library of the animation and the ones that use the library of the cards
- The rule of the motion of M22.01, if the way the rule is read changes

### Out of scope

- The colours, which are M22.02
- The focus, which is M22.03
- The keyboard, which is M22.05 and M22.06
- The removal of the library of the animation, which is a decision of the owner and is written in `TODO.md`

## Dependencies

- M22.01 — the rule of the motion that holds this task
- M21.03 — the motion of the layout and of the components is CSS, and the full pass was left to this milestone

## Files / Areas Expected To Change

- `app/globals.css`
- `src/components/motion/motion.css`
- The components that move
- The rule of the motion of M22.01, if it changes

## Implementation Guidance

1. **The rule is in the stylesheet, in one place.** Every animation and every transition of the site is declared with a name that the rule of the reduced motion knows, and the rule turns all of them off. A rule that names three selectors and leaves the others alone is the rule of today.
2. **The library of the cards is asked, and it answers.** `@cred/neopop-web` reads the media query of the system; the way of asking it is written down in the task and the behaviour is proved in the browser with the system set to "reduce".
3. **The library of the animation is asked too.** The components that still import `framer-motion` use `useReducedMotion`, and the parts that move are not moved when the answer is yes.
4. **The state stays.** The rule is "the thing is not moved", not "the thing does not exist". The card, the menu and the typing indicator keep their two states.
5. **The rule is proved.** An animation is added to the stylesheet without its rule, the run of the rule of the motion fails and names the selector and the file, and the file is put back.

## Acceptance Criteria

- Every animation and every transition that the stylesheets of the site declare is covered by the rule of the reduced motion
- The tilt of the cards does not happen when the system asks for less motion, and the card keeps its two states
- The animation of the components that still use the library of the animation does not happen when the system asks for it
- The typing indicator of the chat shows that the model is writing without the dots that move
- The rule of the motion of M22.01 passes after the task and fails, with the selector and the file, when an animation without its rule is put back
- The site was opened in the browser with the system set to "reduce motion", in the light theme and in the dark theme, and nothing moved
- The lint is clean, the typecheck is clean, and the build succeeds

## Testing Requirements

- Automated: the test of the rule of the motion passes after the task and fails with the selector and the file when an animation without its rule is put back
- Automated: the whole suite passes
- Manual: the system was set to "reduce motion" and the home page, the page of the projects, the page of the resume, the page of the contact, the chat and the palette were opened and watched: nothing moved
- Manual: the same pages were opened with the motion on, to be sure that the site did not lose a state

## Security / Privacy Considerations

- Nothing of this task touches the data of the site
- The media query of the system says nothing about the visitor: it is a preference of the device and it is never sent anywhere

## Performance / Accessibility Considerations

- The motion is the part of the site that can make a visitor ill: the vestibular disorders are a real reason for the preference, and it is honoured by the system itself
- Turning the motion off costs nothing, and the code of the motion is already in the first load: the task changes when it runs and not whether it is there
- PRD §108: the accessibility is not sacrificed for the visual effect. Here the effect is what the reader asks to be left out

## Definition of Done

- Nothing of the site moves when the reader asks for no motion
- Every state of the site is still reachable
- The rule of the motion of M22.01 holds the change
- The whole suite, the lint, the typecheck and the build pass

## Related Requirements

- PRD §71 — reduced-motion support
- PRD §107 — no critical accessibility violations
- PRD §131 — reduced-motion testing
- PRD §75 — the site stays useful when the JavaScript partly fails
- M22.01 — the rule of the motion that holds this task
- M21.03 — the motion of the layout and of the components, which left the full pass to this milestone
