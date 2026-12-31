import assert from 'node:assert/strict';
import test from 'node:test';

import { checkComponentMotion, checkStylesheetMotion } from './motion.ts';
import type { SourceFile } from './source.ts';
import { readFiles, readSiteFiles } from './repo.mts';

/**
 * The stylesheets of the site.
 */
const STYLESHEETS: SourceFile[] = readFiles([
  'app/globals.css',
  'src/components/motion/motion.css',
]);

test('an animation that the rule of the reduced motion does not turn off is a failure', () => {
  const failures = checkStylesheetMotion([
    {
      file: 'app/globals.css',
      source: ['.thing {', '  animation: fade-in 0.3s ease-out both;', '}'].join('\n'),
    },
  ]);

  assert.equal(failures.length, 1);
  assert.equal(failures[0].kind, 'animation-not-reduced');
  assert.equal(failures[0].file, 'app/globals.css');
});

test('a transition that the rule of the reduced motion does not turn off is a failure', () => {
  const failures = checkStylesheetMotion([
    {
      file: 'app/globals.css',
      source: ['.thing {', '  transition: scale 0.2s ease-out;', '}'].join('\n'),
    },
  ]);

  assert.equal(failures.length, 1);
  assert.equal(failures[0].kind, 'transition-not-reduced');
});

test('an animation that the rule of the reduced motion turns off is not a failure', () => {
  const failures = checkStylesheetMotion([
    {
      file: 'app/globals.css',
      source: [
        '.thing {',
        '  animation: fade-in 0.3s ease-out both;',
        '}',
        '',
        '@media (prefers-reduced-motion: reduce) {',
        '  .thing {',
        '    animation: none;',
        '  }',
        '}',
      ].join('\n'),
    },
  ]);

  assert.deepEqual(failures, []);
});

test('a transition that the rule of the reduced motion turns off is not a failure', () => {
  const failures = checkStylesheetMotion([
    {
      file: 'app/globals.css',
      source: [
        '.thing {',
        '  transition: scale 0.2s ease-out;',
        '}',
        '',
        '@media (prefers-reduced-motion: reduce) {',
        '  .thing {',
        '    transition: none;',
        '  }',
        '}',
      ].join('\n'),
    },
  ]);

  assert.deepEqual(failures, []);
});

test('a component that animates and does not ask the system is a failure', () => {
  const failures = checkComponentMotion([
    {
      file: 'src/components/contact/ContactForm.tsx',
      source: [
        "import { motion } from '@/src/components/motion';",
        'export function ContactForm() {',
        '  return <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} />;',
        '}',
      ].join('\n'),
    },
  ]);

  assert.equal(failures.length, 1);
  assert.equal(failures[0].kind, 'component-does-not-ask-the-system');
  assert.equal(failures[0].file, 'src/components/contact/ContactForm.tsx');
});

test('a component that animates and asks the system is not a failure', () => {
  const failures = checkComponentMotion([
    {
      file: 'src/components/contact/ContactForm.tsx',
      source: [
        "import { motion, useReducedMotion } from '@/src/components/motion';",
        'export function ContactForm() {',
        '  const reduced = useReducedMotion();',
        '  return <motion.div animate={{ opacity: reduced ? 1 : 0 }} />;',
        '}',
      ].join('\n'),
    },
  ]);

  assert.deepEqual(failures, []);
});

test('a component that does not animate is not a failure', () => {
  const failures = checkComponentMotion([
    {
      file: 'src/components/ui/Card.tsx',
      source: ['export function Card() {', '  return <div>A card</div>;', '}'].join('\n'),
    },
  ]);

  assert.deepEqual(failures, []);
});

test('the motion of the stylesheets of the site is turned off when the reader asks for it', () => {
  const failures = checkStylesheetMotion(STYLESHEETS);

  // The stylesheets of the site honour the reduced motion today, and the
  // rule holds it.
  assert.deepEqual(failures, []);
});

test('the components of the site that animate do not ask the system today, and the rule says which', () => {
  const failures = checkComponentMotion(readSiteFiles(['.tsx', '.ts']));

  // The state of the site on 2026-12-22: twenty-seven components animate
  // with the motion of the site and none of them asks the system about the
  // reduced motion. The fix of it is the task M22.04, and this test is what
  // becomes green then.
  assert.equal(failures.length, 27);
  assert.ok(failures.every((failure) => failure.kind === 'component-does-not-ask-the-system'));
  assert.ok(failures.every((failure) => failure.file.length > 0));
});
