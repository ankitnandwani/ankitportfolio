import assert from 'node:assert/strict';
import test from 'node:test';

import { checkColourLiterals, heldColours } from './literals.ts';
import { readSiteFiles } from './repo.mts';

test('the rule holds the colours of the design system that carry a text', () => {
  const colours = heldColours();

  assert.ok(colours.some((entry) => entry.colour === '#FF6F00'));
  assert.ok(colours.some((entry) => entry.colour === '#B34E00'));
  assert.ok(colours.some((entry) => entry.colour === '#6B6B6B'));
  assert.ok(colours.some((entry) => entry.colour === '#FFAB40'));
  assert.ok(colours.some((entry) => entry.colour === '#8A8A8A'));
});

test('a colour of the design system that is written in a component is a failure, and the rule says where', () => {
  const failures = checkColourLiterals([
    {
      file: 'src/components/projects/ProjectCard.tsx',
      source: ["const color = '#FF6F00';", 'const other = "#6B6B6B";'].join('\n'),
    },
  ]);

  assert.equal(failures.length, 2);
  assert.equal(failures[0].file, 'src/components/projects/ProjectCard.tsx');
  assert.equal(failures[0].line, 1);
  assert.equal(failures[1].line, 2);
});

test('the colour of the site of before the task M22.02 is a failure of the rule, and the rule names it', () => {
  const failures = checkColourLiterals([
    { file: 'src/components/ui/Input.tsx', source: "const color = '#757575';" },
  ]);

  assert.equal(failures.length, 1);
  assert.equal(failures[0].name, 'the muted text of the site before the task M22.02');
});

test('no component of the site writes a colour of the design system a second time', () => {
  const failures = checkColourLiterals(readSiteFiles(['.tsx', '.ts']));

  // The state of the site on 2026-12-26: the chat, the forms and the page of
  // the error wrote the orange and the grey of the site as values, in
  // fourteen places. The fix of them is the task M22.02, and this test is
  // what became green then.
  assert.deepEqual(
    failures.map((failure) => `${failure.file}:${failure.line} ${failure.name}`),
    []
  );
});
