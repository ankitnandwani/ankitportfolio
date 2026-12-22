import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkComponentMotion, checkStylesheetMotion } from './motion.ts';
import type { SourceFile } from './source.ts';

/**
 * The root of the repository.
 */
const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', '..');

/**
 * The folders of the site that are read by the rule.
 */
const SOURCE_DIRS = ['app', 'src'];

/**
 * The folders of the site that the rule does not read.
 *
 * The rule reads the words of the site, and the words of the rule are the
 * words of the site too: the folder of the rules is left out, the same way
 * the folder of the rules of the performance is left out.
 */
const SKIPPED_DIRS = ['src/lib/accessibility', 'src/lib/performance'];

/**
 * Lists the files of a folder, and of the folders under it.
 *
 * @param directory The folder to walk.
 * @returns The paths of the files.
 */
function listFiles(directory: string): string[] {
  const files: string[] = [];

  for (const entry of readdirSync(directory)) {
    const full = path.join(directory, entry);

    if (statSync(full).isDirectory()) {
      files.push(...listFiles(full));
      continue;
    }

    files.push(full);
  }

  return files;
}

/**
 * Reads the files of the site that the rule reads.
 *
 * @param extensions The endings of the files that are read.
 * @returns The files and their source.
 */
function readSiteFiles(extensions: string[]): SourceFile[] {
  const files: SourceFile[] = [];

  for (const directory of SOURCE_DIRS) {
    for (const file of listFiles(path.join(REPO_ROOT, directory))) {
      if (!extensions.some((extension) => file.endsWith(extension))) {
        continue;
      }

      const relative = path.relative(REPO_ROOT, file).split(path.sep).join('/');

      if (SKIPPED_DIRS.some((skipped) => relative.startsWith(skipped))) {
        continue;
      }

      if (/\.(test|spec)\./.test(relative)) {
        continue;
      }

      files.push({ file: relative, source: readFileSync(file, 'utf8') });
    }
  }

  return files;
}

/**
 * The stylesheets of the site.
 */
const STYLESHEETS: SourceFile[] = [
  {
    file: 'app/globals.css',
    source: readFileSync(path.join(REPO_ROOT, 'app/globals.css'), 'utf8'),
  },
  {
    file: 'src/components/motion/motion.css',
    source: readFileSync(path.join(REPO_ROOT, 'src/components/motion/motion.css'), 'utf8'),
  },
];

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
