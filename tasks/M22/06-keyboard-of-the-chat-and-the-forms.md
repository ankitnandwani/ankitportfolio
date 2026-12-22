# M22.06 — The Keyboard of the Chat, of the Palette and of the Forms

## Objective

Make the three surfaces of the site that take the visitor away from the page — the chat, the command palette and the contact form — reachable, operable and announced with the keyboard alone.

## Context

PRD §71 asks for an accessible chat, for keyboard navigation and for no keyboard traps. PRD §131 asks for the keyboard and the screen reader to be tested.

**The chat is in good shape already.** `src/components/aiChat/ChatPanel.tsx` moves the focus into the panel when it opens, holds it there, gives it back to the element that had it when it closes, and closes with Escape. It carries `role="dialog"`, `aria-label="Ask Ankit's AI"`, `aria-modal` on the phone, and the conversation is a `role="log"` with `aria-live="polite"`.

**What is missing in the chat.** The input of the panel has a placeholder but **no name**: a reader of the screen reads the placeholder as the name of the field, and a placeholder is not a name — it disappears as soon as the visitor types. The launcher of the chat has no name of its own that says what it does, and the state of the panel (open or closed) is not announced.

**The palette.** `src/components/command-palette/CommandPaletteDialog.tsx` takes the focus when it opens and closes with Escape. It has no trap of the focus, no name of the surface, and no name of the input: the list of the commands is not a list to a reader of the screen.

**The form.** `src/components/contact/ContactForm.tsx` writes the fields with `id={`contact-${fieldName}`}` and marks the error with `aria-invalid` somewhere in the file, but the error of a field is not tied to the field with `aria-describedby`, and the result of the sending is not announced to the reader of the screen.

## Requirements

### 1. The chat is operable and it is announced

- The input of the panel has a **name** that is not the placeholder.
- The launcher has a name that says what it opens, and the state of the panel is announced when it opens and when it closes.
- The answer of the model is announced as it arrives, and the "the model is writing" state is announced too, without the dots that move being the only sign of it.
- The focus trap of the panel stays, and **the Escape key always lets it out**. The trap of a surface that is not modal is a trap that a person who uses the keyboard cannot leave.
- The button that sends the message has a name, and so does the one that closes the panel.

### 2. The palette is a list that can be walked

- The surface has a name, and the input has a name of its own.
- The list of the commands is a list (`role="listbox"` with `role="option"`), and the option that is chosen is announced (`aria-selected`).
- The arrow keys move between the commands, and the Escape key closes the palette and gives the focus back to the element that had it.
- The focus is held inside the palette while it is open.

### 3. The form tells what is wrong

- Every field has a label that is tied to it, and the error of a field is tied to the field with `aria-describedby`.
- The error of the sending is announced, and the focus goes to it.
- The fields are in the order of the reading of the page, and the button of the sending is the last thing the keyboard reaches.

## Scope

### In scope

- `src/components/aiChat/` — the panel, the launcher and the messages
- `src/components/command-palette/`
- `src/components/contact/ContactForm.tsx` and `src/components/contact/ContactFormField.tsx`
- The tests of the three surfaces

### Out of scope

- The navigation and the menu of the phone, which are M22.05
- The names of the controls of the site in general, which are M22.07
- The focus that is seen, which is M22.03
- The look of the surfaces, which does not change
- The behaviour of the model, the rate limit and the answers, which do not change

## Dependencies

- M22.01 — the rules of the repository
- M22.03 — the focus that is seen, so that the focus of the surfaces is seen when it moves

## Files / Areas Expected To Change

- `src/components/aiChat/ChatPanel.tsx`, `src/components/aiChat/ChatMessage.tsx`, `src/components/aiChat/StreamingMessage.tsx`, `src/components/aiChat/ChatWrapper.tsx`
- `src/components/command-palette/CommandPaletteDialog.tsx`
- `src/components/contact/ContactForm.tsx`, `src/components/contact/ContactFormField.tsx`
- The tests of the three surfaces

## Implementation Guidance

1. **A label is not a placeholder.** A placeholder disappears when the visitor types, and a reader of the screen reads it as the name. Every field of the chat and of the form gets a real label, hidden with the class of the screen reader when the look does not want it seen.
2. **The pattern of the chat is the pattern of the menu.** The menu of the phone of M22.05 copies the three things that the chat already does: the focus goes in, the focus is held, the focus comes back. One shape, three surfaces.
3. **The trap is only for a surface that is modal.** The panel of the chat is modal on the phone (`aria-modal={isMobile}`) and it is not modal on the desktop, and the trap follows the modality. A trap on a surface that is not modal keeps the focus in a place the visitor did not ask to be.
4. **The list of the palette is a list.** `role="listbox"` and `role="option"` with `aria-selected` are what a reader of the screen understands, and the arrow keys are what moves the chosen one.
5. **The error of the form is tied to the field.** `aria-describedby` is the tie, and the `id` of the error is what it points at. The same error, seen and heard.
6. **The result of the sending is announced.** A region with `aria-live="polite"` that says whether the message went or what was wrong with it.

## Acceptance Criteria

- Every field of the chat and of the form has a name that is not the placeholder
- The launcher of the chat, the button of the sending, the button that closes the panel and the buttons of the form have names
- The state of the panel of the chat is announced when it opens and when it closes, and the answer of the model is announced as it arrives
- The palette is a list that a reader of the screen understands, the arrow keys move the chosen command, and the Escape key closes it and gives the focus back
- The error of a field of the form is tied to the field with `aria-describedby`, and the result of the sending is announced and takes the focus
- The focus is held inside a surface only while it is modal, and the Escape key always lets it out
- The whole suite passes, the lint is clean, the typecheck is clean, and the build succeeds

## Testing Requirements

- Automated: the tests of the three surfaces read the attributes of the markup: the name of the field, the role of the list, the tie of the error
- Automated: the whole suite passes
- Manual: the chat was opened, a question was written and sent, and the answer was read with the keyboard alone
- Manual: the palette was opened with the keyboard, the commands were walked with the arrow keys, and the Escape key closed it
- Manual: the form was filled with a wrong address and with a missing name, and the errors were heard by the reader of the screen

## Security / Privacy Considerations

- Nothing of this task touches the data of the site, and no answer of the model is written in an attribute of the page: the attributes carry names and states and nothing else
- The label of a field is a name and not the content of the field: nothing a visitor writes is put in the markup

## Performance / Accessibility Considerations

- The attributes of the markup cost nothing to the visitor
- The chat is loaded on demand since M21.02, and the names of its fields are inside the code that is already loaded when it is opened
- PRD §108: the accessibility is not sacrificed for the visual effect. A label that is seen by the reader and hidden by the eye is the effect that is given up

## Definition of Done

- The chat, the palette and the form are usable with the keyboard alone and are announced
- Every field has a name and every error is tied to its field
- There is no trap that the Escape key does not leave
- The whole suite, the lint, the typecheck and the build pass

## Related Requirements

- PRD §71 — accessible chat, keyboard navigation, no keyboard traps, screen-reader labels
- PRD §107 — no critical accessibility violations
- PRD §131 — keyboard testing, screen reader testing
- PRD §36, §78 — what the answers of the chat and of the form carry, and what they must not keep
- M22.03 — the focus that is seen
- M22.05 — the navigation and the menu of the phone
