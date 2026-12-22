import assert from 'node:assert/strict';
import test from 'node:test';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { checkFocus } from './focus.ts';
import { readCssBlocks, readThemeColours, type SourceFile } from './source.ts';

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

test('the stylesheets of the site are read as blocks, and the rule of the reduced motion holds the rules', () => {
  const blocks = readCssBlocks(STYLESHEETS[0].source);

  assert.ok(blocks.length > 0);

  const reduced = blocks.filter((block) => block.reducedMotion);

  assert.ok(reduced.length > 0);

  // The rule of the reduced motion holds the rules that are written inside
  // it, and those rules do not repeat the name of the media query.
  assert.ok(
    reduced.some((block) => block.selector.includes('prefers-reduced-motion')),
    'the stylesheet declares a rule of the reduced motion'
  );
  assert.ok(
    reduced.some((block) => block.selector.includes('.page-fade-in')),
    'the rule of the reduced motion holds the rules that are inside it'
  );
});

test('the theme of the site knows the colours that it declares', () => {
  const colours = readThemeColours(STYLESHEETS);

  assert.ok(colours.includes('background'));
  assert.ok(colours.includes('foreground'));
});

test('a focus that is taken away and is not replaced is a failure', () => {
  const failures = checkFocus(
    [
      {
        file: 'src/components/ui/Card.tsx',
        source: ['<div className="focus:outline-none">A card</div>'].join('\n'),
      },
    ],
    STYLESHEETS
  );

  const removal = failures.filter((failure) => failure.kind === 'focus-removed-without-indicator');

  assert.equal(removal.length, 1);
  assert.equal(removal[0].file, 'src/components/ui/Card.tsx');
  assert.equal(removal[0].line, 1);
});

test('a focus that is taken away and is replaced by a ring of the theme is not a failure of the removal', () => {
  const failures = checkFocus(
    [
      {
        file: 'src/components/ui/Card.tsx',
        source: [
          '<div className="focus-visible:outline-none focus-visible:ring-2">A card</div>',
        ].join('\n'),
      },
    ],
    [
      {
        file: 'app/globals.css',
        source: ':focus-visible { outline: 2px solid #0D47A1; }',
      },
    ]
  );

  assert.equal(
    failures.filter((failure) => failure.kind === 'focus-removed-without-indicator').length,
    0
  );
});

test('a ring of a colour that the theme does not know is a failure, because the class of it is not generated', () => {
  const failures = checkFocus(
    [
      {
        file: 'src/components/ui/Card.tsx',
        source: [
          '<div className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">',
        ].join('\n'),
      },
    ],
    [{ file: 'app/globals.css', source: ':focus-visible { outline: 2px solid #0D47A1; }' }]
  );

  const generated = failures.filter((failure) => failure.kind === 'focus-colour-not-generated');

  assert.equal(generated.length, 1);
  assert.equal(generated[0].file, 'src/components/ui/Card.tsx');
});

test('a ring of a colour that the theme knows is not a failure', () => {
  const failures = checkFocus(
    [
      {
        file: 'src/components/ui/Card.tsx',
        source: [
          '<div className="focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">',
        ].join('\n'),
      },
    ],
    [
      {
        file: 'app/globals.css',
        source:
          ':focus-visible { outline: 2px solid #0D47A1; } @theme { --color-primary: #0D47A1; }',
      },
    ]
  );

  assert.equal(
    failures.filter((failure) => failure.kind === 'focus-colour-not-generated').length,
    0
  );
});

test('a ring that is too faint is a failure, because it is not seen', () => {
  const failures = checkFocus(
    [
      {
        file: 'src/components/command-palette/CommandPaletteDialog.tsx',
        source: [
          '<input className="focus:outline-none focus:ring-2 focus:ring-primary/20" />',
        ].join('\n'),
      },
    ],
    [{ file: 'app/globals.css', source: ':focus-visible { outline: 2px solid #0D47A1; }' }]
  );

  const faint = failures.filter((failure) => failure.kind === 'focus-indicator-not-seen');

  assert.equal(faint.length, 1);
});

test('the stylesheets of the site that do not declare a focus that is seen are a failure of the site', () => {
  const failures = checkFocus([], [{ file: 'app/globals.css', source: '.a { color: red; }' }]);

  const noRule = failures.filter((failure) => failure.kind === 'no-focus-rule-in-the-site');

  assert.equal(noRule.length, 1);
});

test('the focus of the site of today is not seen, and the rule says where', () => {
  const failures = checkFocus(readSiteFiles(['.tsx', '.ts']), STYLESHEETS);

  const counts: Record<string, number> = {};

  for (const failure of failures) {
    counts[failure.kind] = (counts[failure.kind] ?? 0) + 1;
  }

  // The state of the site on 2026-12-22. The theme of the site knows two
  // colours today and the components ask for rings of a third one, and no
  // stylesheet of the site declares a focus that is seen. The fix of it is
  // the task M22.03, and this test is what becomes green then.
  assert.deepEqual(counts, {
    'no-focus-rule-in-the-site': 1,
    'focus-colour-not-in-the-design-system': 3,
    'focus-colour-not-generated': 8,
    'focus-indicator-not-seen': 1,
  });
});
