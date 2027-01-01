import assert from 'node:assert/strict';
import test from 'node:test';

import { readFiles } from '../../lib/accessibility/repo.mts';

/**
 * Tests for M22.06 — The keyboard of the chat, of the palette and of the forms.
 *
 * These tests read the source of the three surfaces and verify that the
 * attributes required by the task are present: names for fields and buttons,
 * roles for lists and options, and the tie between errors and fields.
 */

/**
 * The source files of the chat surfaces.
 */
const CHAT_FILES = readFiles([
  'src/components/aiChat/ChatLauncher.tsx',
  'src/components/aiChat/ChatPanel.tsx',
  'src/components/aiChat/ChatInput.tsx',
  'src/components/aiChat/ChatControls.tsx',
  'src/components/aiChat/StreamingMessage.tsx',
  'src/components/aiChat/TypingIndicator.tsx',
]);

/**
 * The source files of the command palette.
 */
const PALETTE_FILES = readFiles([
  'src/components/command-palette/CommandPaletteDialog.tsx',
]);

/**
 * The source files of the contact form.
 */
const FORM_FILES = readFiles([
  'src/components/contact/ContactForm.tsx',
  'src/components/contact/ContactFormField.tsx',
  'src/components/contact/ContactFormError.tsx',
  'src/components/ui/Input.tsx',
  'src/components/ui/Textarea.tsx',
]);

test('the chat input has a name that is not the placeholder', () => {
  const chatInput = CHAT_FILES.find((f) => f.file.endsWith('ChatInput.tsx'));
  assert.ok(chatInput, 'ChatInput.tsx is read');
  assert.ok(
    chatInput!.source.includes('aria-label="Chat message input"'),
    'the textarea carries aria-label'
  );
});

test('the chat launcher has a name that says what it opens', () => {
  const launcher = CHAT_FILES.find((f) => f.file.endsWith('ChatLauncher.tsx'));
  assert.ok(launcher, 'ChatLauncher.tsx is read');
  assert.ok(
    launcher!.source.includes("ariaLabel = 'Ask Ankit"),
    'the launcher carries an aria-label default'
  );
});

test('the chat launcher announces whether the panel is open', () => {
  const launcher = CHAT_FILES.find((f) => f.file.endsWith('ChatLauncher.tsx'));
  assert.ok(launcher, 'ChatLauncher.tsx is read');
  assert.ok(
    launcher!.source.includes('aria-expanded={isOpen}'),
    'the launcher carries aria-expanded'
  );
  assert.ok(
    launcher!.source.includes('aria-controls="chat-panel"'),
    'the launcher addresses the panel with aria-controls'
  );
});

test('the chat panel is a dialog with a name', () => {
  const panel = CHAT_FILES.find((f) => f.file.endsWith('ChatPanel.tsx'));
  assert.ok(panel, 'ChatPanel.tsx is read');
  assert.ok(
    panel!.source.includes('role="dialog"'),
    'the panel carries role="dialog"'
  );
  assert.ok(
    panel!.source.includes('aria-label="Ask Ankit\'s AI"'),
    'the panel carries an aria-label'
  );
});

test('the chat close button has a name', () => {
  const controls = CHAT_FILES.find((f) => f.file.endsWith('ChatControls.tsx'));
  assert.ok(controls, 'ChatControls.tsx is read');
  assert.ok(
    controls!.source.includes('aria-label="Close chat"'),
    'the close button carries aria-label'
  );
});

test('the chat send button has a name', () => {
  const input = CHAT_FILES.find((f) => f.file.endsWith('ChatInput.tsx'));
  assert.ok(input, 'ChatInput.tsx is read');
  assert.ok(
    input!.source.includes('aria-label="Send message"'),
    'the send button carries aria-label'
  );
});

test('the model is writing state is announced', () => {
  const typing = CHAT_FILES.find((f) => f.file.endsWith('TypingIndicator.tsx'));
  assert.ok(typing, 'TypingIndicator.tsx is read');
  assert.ok(
    typing!.source.includes('aria-label="Assistant is typing"'),
    'the typing indicator carries an aria-label'
  );
  assert.ok(
    typing!.source.includes('aria-live="polite"'),
    'the typing indicator is a polite live region'
  );
});

test('the streaming message is announced as busy', () => {
  const streaming = CHAT_FILES.find((f) => f.file.endsWith('StreamingMessage.tsx'));
  assert.ok(streaming, 'StreamingMessage.tsx is read');
  assert.ok(
    streaming!.source.includes('aria-busy="true"'),
    'the streaming message carries aria-busy'
  );
});

test('the conversation log is a polite live region', () => {
  const panel = CHAT_FILES.find((f) => f.file.endsWith('ChatPanel.tsx'));
  assert.ok(panel, 'ChatPanel.tsx is read');
  assert.ok(
    panel!.source.includes('role="log"'),
    'the conversation carries role="log"'
  );
  assert.ok(
    panel!.source.includes('aria-live="polite"'),
    'the conversation is a polite live region'
  );
});

test('the palette surface is a named dialog', () => {
  const palette = PALETTE_FILES.find((f) => f.file.endsWith('CommandPaletteDialog.tsx'));
  assert.ok(palette, 'CommandPaletteDialog.tsx is read');
  assert.ok(
    palette!.source.includes('role="dialog"'),
    'the palette carries role="dialog"'
  );
  assert.ok(
    palette!.source.includes('aria-label="Command palette"'),
    'the palette is named'
  );
  assert.ok(
    palette!.source.includes('aria-modal="true"'),
    'the palette is modal'
  );
});

test('the palette search input has a name', () => {
  const palette = PALETTE_FILES.find((f) => f.file.endsWith('CommandPaletteDialog.tsx'));
  assert.ok(palette, 'CommandPaletteDialog.tsx is read');
  assert.ok(
    palette!.source.includes('aria-label="Search commands"'),
    'the search input carries aria-label'
  );
});

test('the palette command list is a listbox', () => {
  const palette = PALETTE_FILES.find((f) => f.file.endsWith('CommandPaletteDialog.tsx'));
  assert.ok(palette, 'CommandPaletteDialog.tsx is read');
  assert.ok(
    palette!.source.includes('role="listbox"'),
    'the command list carries role="listbox"'
  );
});

test('the palette commands are options with aria-selected', () => {
  const palette = PALETTE_FILES.find((f) => f.file.endsWith('CommandPaletteDialog.tsx'));
  assert.ok(palette, 'CommandPaletteDialog.tsx is read');
  assert.ok(
    palette!.source.includes('role="option"'),
    'each command carries role="option"'
  );
  assert.ok(
    palette!.source.includes('aria-selected={isSelected}'),
    'the chosen option carries aria-selected'
  );
});

test('every contact form field has a label tied to it', () => {
  const field = FORM_FILES.find((f) => f.file.endsWith('ContactFormField.tsx'));
  assert.ok(field, 'ContactFormField.tsx is read');
  assert.ok(
    field!.source.includes('label={label}'),
    'the field passes a label to the input'
  );
});

test('the contact form error is tied to the field with aria-describedby', () => {
  const input = FORM_FILES.find((f) => f.file.endsWith('Input.tsx'));
  const textarea = FORM_FILES.find((f) => f.file.endsWith('Textarea.tsx'));
  assert.ok(input, 'Input.tsx is read');
  assert.ok(textarea, 'Textarea.tsx is read');
  assert.ok(
    input!.source.includes('aria-describedby={describedBy}'),
    'the input ties errors to the field with aria-describedby'
  );
  assert.ok(
    textarea!.source.includes('aria-describedby={describedBy}'),
    'the textarea ties errors to the field with aria-describedby'
  );
});

test('the contact form error is announced', () => {
  const error = FORM_FILES.find((f) => f.file.endsWith('ContactFormError.tsx'));
  assert.ok(error, 'ContactFormError.tsx is read');
  assert.ok(
    error!.source.includes('role="alert"'),
    'the error carries role="alert"'
  );
  assert.ok(
    error!.source.includes('aria-live="assertive"'),
    'the error is an assertive live region'
  );
});

test('the contact form error container can receive focus', () => {
  const error = FORM_FILES.find((f) => f.file.endsWith('ContactFormError.tsx'));
  assert.ok(error, 'ContactFormError.tsx is read');
  assert.ok(
    error!.source.includes('tabIndex={-1}'),
    'the error container can receive focus'
  );
});

test('the contact form focuses the error on submission failure', () => {
  const form = FORM_FILES.find((f) => f.file.endsWith('ContactForm.tsx'));
  assert.ok(form, 'ContactForm.tsx is read');
  assert.ok(
    form!.source.includes('errorRef.current.focus()'),
    'the form focuses the error container on submission failure'
  );
});
