import assert from 'node:assert/strict';
import test from 'node:test';

import { readFiles } from '../../lib/accessibility/repo.mts';

/** Components that render text supplied by a visitor or by an external
 *  source, in scope of the M23.03 XSS protection audit. */
const COMPONENTS = readFiles([
  'src/components/aiChat/ChatMessage.tsx',
  'src/components/aiChat/StreamingMessage.tsx',
  'src/components/contact/ContactForm.tsx',
  'src/components/contact/ContactFormError.tsx',
  'src/components/contact/ContactFormSuccess.tsx',
  'src/components/jobFit/JobFitResults.tsx',
  'src/components/projects/ProjectCard.tsx',
  'src/components/socialHub/SocialHub.tsx',
  'src/components/testimonials/TestimonialCard.tsx',
]);

/** The two components whose shared `formatContent` parses markdown-like
 *  markup (`**bold**`, `*italic*`, `` `code` ``) and renders visitor text. */
const CHAT_COMPONENTS = readFiles([
  'src/components/aiChat/ChatMessage.tsx',
  'src/components/aiChat/StreamingMessage.tsx',
]);

test('no in-scope component uses dangerouslySetInnerHTML', () => {
  for (const file of COMPONENTS) {
    assert.ok(
      !file.source.includes('dangerouslySetInnerHTML'),
      `${file.file} does not use dangerouslySetInnerHTML, so visitor text cannot be rendered as raw HTML`
    );
  }
});

test('no in-scope component writes visitor text to innerHTML', () => {
  for (const file of COMPONENTS) {
    assert.ok(
      !file.source.includes('innerHTML'),
      `${file.file} does not write to innerHTML`
    );
  }
});

test('chat formatContent never renders visitor text as raw HTML', () => {
  for (const file of CHAT_COMPONENTS) {
    const source = file.source;
    assert.ok(
      !source.includes('dangerouslySetInnerHTML'),
      `${file.file} formatContent does not use dangerouslySetInnerHTML`
    );
    assert.ok(
      !source.includes('innerHTML'),
      `${file.file} formatContent does not write to innerHTML`
    );
    // formatContent only ever creates <code>, <strong> and <em> elements and
    // interpolates every visitor-text slice as a { ... } JSX child, which
    // React escapes automatically. It never creates an <a> element, so a
    // javascript: URL in a message cannot become a clickable link.
    assert.ok(
      !/<a\b/.test(source),
      `${file.file} formatContent does not render anchor elements from visitor text`
    );
    // Each recognised construct renders its captured text as a JSX child,
    // which is escaped: <script> becomes &lt;script&gt; in the output.
    assert.ok(
      source.includes('{part.slice(1, -1)}'),
      `${file.file} renders code content as an escaped JSX child`
    );
    assert.ok(
      source.includes('{bp.slice(2, -2)}'),
      `${file.file} renders bold content as an escaped JSX child`
    );
    assert.ok(
      source.includes('{ip.slice(1, -1)}'),
      `${file.file} renders italic content as an escaped JSX child`
    );
  }
});

test('contact form renders field values as escaped input values, not as HTML', () => {
  const contactForm = COMPONENTS.find((file) => file.file.endsWith('ContactForm.tsx'));
  assert.ok(contactForm, 'ContactForm.tsx is read');
  const source = contactForm!.source;
  assert.ok(
    !source.includes('dangerouslySetInnerHTML'),
    'ContactForm does not use dangerouslySetInnerHTML'
  );
  // Every field value is bound through the `value=` prop of Input/Textarea,
  // which React escapes as an attribute value. It is never set as element
  // content that could be parsed as HTML.
  assert.ok(
    source.includes('value={value}'),
    'ContactForm binds each field value through the value prop'
  );
  // The submission error message is handed to ContactFormError as a `message`
  // prop and rendered as `{message}` JSX text, which is escaped.
  assert.ok(
    source.includes('<ContactFormError'),
    'ContactForm renders errors through ContactFormError'
  );
});

test('contact form error renders its message as escaped JSX text', () => {
  const error = COMPONENTS.find((file) => file.file.endsWith('ContactFormError.tsx'));
  assert.ok(error, 'ContactFormError.tsx is read');
  assert.ok(
    error!.source.includes('{message}'),
    'ContactFormError renders the message as escaped JSX text'
  );
  assert.ok(
    !error!.source.includes('dangerouslySetInnerHTML'),
    'ContactFormError does not use dangerouslySetInnerHTML'
  );
});

test('job fit results render narrative fields as escaped JSX text', () => {
  const results = COMPONENTS.find((file) => file.file.endsWith('JobFitResults.tsx'));
  assert.ok(results, 'JobFitResults.tsx is read');
  const source = results!.source;
  assert.ok(
    !source.includes('dangerouslySetInnerHTML'),
    'JobFitResults does not use dangerouslySetInnerHTML'
  );
  // Each narrative field and each list point is interpolated as a { ... }
  // JSX child, which React escapes: <script>alert(1)</script> becomes
  // &lt;script&gt;alert(1)&lt;/script&gt; in the output.
  assert.ok(
    source.includes('{analysis.overallPositioning}'),
    'overallPositioning is rendered as escaped JSX text'
  );
  assert.ok(
    source.includes('{analysis.learningAgility}'),
    'learningAgility is rendered as escaped JSX text'
  );
  assert.ok(
    source.includes('{analysis.recommendedPositioning}'),
    'recommendedPositioning is rendered as escaped JSX text'
  );
  assert.ok(
    source.includes('{point}'),
    'list points are rendered as escaped JSX text'
  );
  // The analysed job description is rendered inside a <pre> as escaped text.
  assert.ok(
    source.includes('<pre') && source.includes('{jobDescription}'),
    'the analysed job description is rendered as escaped JSX text'
  );
  // Source titles are rendered as escaped JSX text, never as link targets
  // built from visitor data.
  assert.ok(
    source.includes('{source.sourceTitle}'),
    'source titles are rendered as escaped JSX text'
  );
});

test('project card, social hub and testimonial card render data as escaped JSX text', () => {
  for (const file of COMPONENTS) {
    if (
      !(
        file.file.endsWith('ProjectCard.tsx') ||
        file.file.endsWith('SocialHub.tsx') ||
        file.file.endsWith('TestimonialCard.tsx')
      )
    ) {
      continue;
    }
    assert.ok(
      !file.source.includes('dangerouslySetInnerHTML'),
      `${file.file} does not use dangerouslySetInnerHTML`
    );
    // Project data and social/testimonial data come from src/data/ and are
    // interpolated as { ... } JSX children, which React escapes.
    assert.ok(
      /\{\s*[A-Za-z]+\s*\}/.test(file.source),
      `${file.file} interpolates data as escaped JSX children`
    );
  }
});
