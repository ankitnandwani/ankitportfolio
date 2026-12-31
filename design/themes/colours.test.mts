import assert from 'node:assert/strict';
import test from 'node:test';

import { contrastRatio } from '../contrast.ts';
import { coloursOf, textCandidatesOf, textOn } from './colours.ts';

test('the name of a theme gives the colours of that theme', () => {
  assert.equal(coloursOf('light').background, '#FFFFFF');
  assert.equal(coloursOf('dark').background, '#121212');
  assert.equal(coloursOf('dark').surface, '#1E1E1E');
});

test('a text of a theme is written in the text of the theme or in its background', () => {
  assert.deepEqual(textCandidatesOf(coloursOf('light')), ['#212121', '#FFFFFF']);
  assert.deepEqual(textCandidatesOf(coloursOf('dark')), ['#E0E0E0', '#121212']);
});

test('the text on the accent of the site is the one that can be read on it', () => {
  const light = coloursOf('light');
  const dark = coloursOf('dark');

  // The white on the orange of the site was 2.79 and the near black on it is
  // 5.77. The orange of the dark theme is the amber of the site, and the
  // near black of the dark theme is 9.95 on it.
  assert.ok(contrastRatio(textOn(light.accent, light), light.accent) >= 4.5);
  assert.ok(contrastRatio(textOn(dark.accent, dark), dark.accent) >= 4.5);
});

test('every colour of a theme can carry a text', () => {
  for (const theme of ['light', 'dark'] as const) {
    const colours = coloursOf(theme);

    for (const colour of Object.values(colours)) {
      const text = textOn(colour, colours);

      assert.ok(
        contrastRatio(text, colour) >= 4.5,
        `the text on ${colour} of the ${theme} theme is ${contrastRatio(text, colour).toFixed(2)}`
      );
    }
  }
});
