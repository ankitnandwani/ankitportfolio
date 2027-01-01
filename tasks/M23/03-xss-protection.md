# M23.03 – XSS Protection Audit

## Objective

Verify that no visitor‑supplied text is rendered into the page without escaping, so that a reflected or stored XSS attack cannot execute JavaScript in a visitor’s browser.

## Context

PRD §80 lists “XSS protection” and “output sanitization.” The site renders user‑supplied text in several places:

- Chat messages (user and assistant) — rendered by `src/components/aiChat/ChatMessage.tsx` and `StreamingMessage.tsx`.
- Contact form fields — rendered by `src/components/contact/ContactForm.tsx`, `ContactFormError.tsx`, `ContactFormSuccess.tsx`.
- Job description analysis results — rendered by `src/components/jobFit/JobFitResults.tsx`.
- Project cards — rendered by `src/components/projects/ProjectCard.tsx`.
- Social hub links — rendered by `src/components/socialHub/SocialHub.tsx`.
- Testimonials — rendered by `src/components/testimonials/TestimonialCard.tsx`.

`ChatMessage.tsx` and `StreamingMessage.tsx` use a `formatContent` function that parses `**bold**`, `*italic*`, and `` `code` `` markup and renders it as React elements (`<strong>`, `<em>`, `<code>`). This is a potential XSS vector if the markup parsing is not careful.

## Requirements

### 1. No dangerous HTML rendering

- No component uses `dangerouslySetInnerHTML` with visitor‑supplied data.
- No component interpolates visitor text into an HTML attribute or a `<script>` context.
- The `formatContent` function in `ChatMessage.tsx` escapes all text that is not part of a recognised markdown construct (`**`, `*`, `` ` ``).

### 2. Chat markdown parsing is safe

- `formatContent` splits on backticks, `**`, and `*` and renders only the text between them as plain text; no HTML attribute is ever constructed from visitor input.
- A message containing `<script>alert(1)</script>` is rendered as literal text, not as an executable script.
- A message containing `javascript:alert(1)` in a link context (if any link rendering exists) is not rendered as a clickable link.

## Scope

### In scope

- `src/components/aiChat/ChatMessage.tsx` — the `formatContent` function and all rendering of visitor text.
- `src/components/aiChat/StreamingMessage.tsx` — same.
- `src/components/contact/` — all rendering of form field values.
- `src/components/jobFit/JobFitResults.tsx` — all rendering of analysis output.
- `src/components/projects/ProjectCard.tsx` — all rendering of project data.
- `src/components/socialHub/SocialHub.tsx` — all rendering of social link URLs.
- `src/components/testimonials/TestimonialCard.tsx` — all rendering of testimonial text.

### Out of scope

- The chat API route (`app/api/chat/route.ts`) — it validates input but does not render HTML.
- Server‑side rendered pages — they render data from `src/data/`, which is not visitor‑supplied.

## Dependencies

- M22 — complete.
- `src/components/aiChat/ChatMessage.tsx` — the existing `formatContent` function.

## Files / Areas Expected To Change

- None expected (this is an audit task); if an XSS vector is found, the fix is in the component that renders it.
- `scripts/measureAccessibility.mts` (created by M23.11; not changed here).

## Implementation Guidance

1. **Read every component that renders visitor text** and confirm it uses JSX text interpolation (`{text}`) or `textContent`, never `dangerouslySetInnerHTML`.
2. **Read `formatContent` in `ChatMessage.tsx`** and confirm every text segment is rendered as JSX text, not as HTML.
3. **Test with XSS payloads**: add unit tests that feed `formatContent` and the chat message renderer a string containing `<script>`, `<img onerror=`, `javascript:`, `onload=`, etc., and assert the rendered output contains the text literally, not as HTML.
4. **Check `next.config.ts`** for `dangerouslySetHTML` or similar Next.js features (none expected).

## Acceptance Criteria

- No component uses `dangerouslySetInnerHTML` with visitor data.
- A test renders `ChatMessage` / `StreamingMessage` with an XSS payload and asserts the DOM contains the literal text, not executable script.
- A test renders every contact form field value with an XSS payload and asserts it is escaped.
- A test renders `JobFitResults` with an XSS payload in any narrative field and asserts it is escaped.
- The whole suite passes, lint is clean, typecheck is clean.

## Testing Requirements

- Automated: XSS payload rendering tests for chat messages, contact form fields, and job fit results.
- Automated: the whole suite passes.
- Manual: paste an XSS payload into the chat input and confirm it is displayed as text, not executed.

## Security / Privacy Considerations

- XSS payloads are test strings only; no real attack is executed.
- No visitor data is sent anywhere during testing.

## Performance / Accessibility Considerations

- Escaping text adds negligible cost.
- Escaped text is still announced by screen readers.

## Definition of Done

- No XSS vector exists in any component that renders visitor text.
- Tests assert XSS payloads are escaped.
- The whole suite, the lint, the typecheck and the build pass.

## Related Requirements

- PRD §80 — XSS protection, output sanitization
- PRD §132 — XSS