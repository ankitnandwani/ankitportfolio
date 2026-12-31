import assert from 'node:assert/strict';
import test from 'node:test';

import { checkFocus } from './focus.ts';
import { contrastRatio } from '../../../design/contrast.ts';
import { darkTheme } from '../../../design/themes/dark.ts';
import { lightTheme } from '../../../design/themes/light.ts';
import {
  findVisibleFocusRules,
  readCssBlocks,
  readThemeColours,
  type SourceFile,
} from './source.ts';
import { readFiles, readSiteFiles } from './repo.mts';

/**
 * The stylesheets of the site.
 */
const STYLESHEETS: SourceFile[] = readFiles([
  'app/globals.css',
  'src/components/motion/motion.css',
]);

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

test('the shared outline has at least 3:1 contrast on every theme surface', () => {
  const lightIndicator = lightTheme.colors.primary;
  const darkIndicator = darkTheme.colors.primary;
  const blocks = STYLESHEETS.flatMap((stylesheet) => readCssBlocks(stylesheet.source));
  const lightThemeBlock = blocks.find((block) =>
    block.declarations.includes('--focus-indicator:') && block.declarations.includes('#0d47a1')
  );
  const darkThemeBlock = blocks.find((block) =>
    block.declarations.includes('--focus-indicator:') && block.declarations.includes('#90caf9')
  );

  assert.ok(lightThemeBlock?.declarations.includes(`--focus-indicator: ${lightIndicator.toLowerCase()}`));
  assert.ok(darkThemeBlock?.declarations.includes(`--focus-indicator: ${darkIndicator.toLowerCase()}`));

  for (const surface of [lightTheme.colors.background, lightTheme.colors.surface]) {
    assert.ok(contrastRatio(lightIndicator, surface) >= 3, `${lightIndicator} on ${surface}`);
  }

  for (const surface of [darkTheme.colors.background, darkTheme.colors.surface]) {
    assert.ok(contrastRatio(darkIndicator, surface) >= 3, `${darkIndicator} on ${surface}`);
  }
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

test('the shared focus rule covers the site and leaves no local removals behind', () => {
  const failures = checkFocus(readSiteFiles(['.tsx', '.ts']), STYLESHEETS);

  const counts: Record<string, number> = {};

  for (const failure of failures) {
    counts[failure.kind] = (counts[failure.kind] ?? 0) + 1;
  }

  assert.deepEqual(counts, {});
});

test('the shared focus rule is an offset outline at least two pixels wide', () => {
  const rules = findVisibleFocusRules(STYLESHEETS);

  assert.equal(rules.length, 1);
  assert.equal(rules[0].selector, ':focus-visible');
  assert.match(rules[0].declarations, /outline:\s*2px solid var\(--focus-indicator\)/);
  assert.match(rules[0].declarations, /outline-offset:\s*2px/);
});
