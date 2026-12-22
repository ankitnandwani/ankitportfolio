import test from 'node:test';
import assert from 'node:assert/strict';

import {
  blend,
  checkContrast,
  contrastRatio,
  designSystemPairs,
  relativeLuminance,
  requiredRatio,
  type ColourPair,
} from './contrast.ts';

test('the relative luminance of black is zero and the one of white is one', () => {
  assert.equal(relativeLuminance('#000000'), 0);
  assert.equal(relativeLuminance('#FFFFFF'), 1);
});

test('the contrast of a colour with itself is one', () => {
  assert.equal(contrastRatio('#FFFFFF', '#FFFFFF'), 1);
});

test('the contrast of black and white is twenty-one', () => {
  assert.equal(Number(contrastRatio('#000000', '#FFFFFF').toFixed(2)), 21);
});

test('the contrast is the same whichever way the two colours are given', () => {
  assert.equal(contrastRatio('#0D47A1', '#FFFFFF'), contrastRatio('#FFFFFF', '#0D47A1'));
});

test('the contrast of the accent of the site on the panel of the cards is the number that Lighthouse wrote down', () => {
  // The tool of Lighthouse wrote 2.67 on the panel of the cards on the page
  // of the site on 2026-12-22, and the rule of the repository has to agree
  // with the tool.
  assert.equal(Number(contrastRatio('#FF6F00', '#FAFAFA').toFixed(2)), 2.67);
  assert.equal(Number(contrastRatio('#FF6F00', '#FFFFFF').toFixed(2)), 2.79);
});

test('the text of the ordinary size needs four and a half and the large text needs three', () => {
  assert.equal(requiredRatio('normal'), 4.5);
  assert.equal(requiredRatio('large'), 3);
});

test('a pair that reaches the ratio that its text needs is not a failure', () => {
  const pairs: ColourPair[] = [
    {
      name: 'the text on the background',
      foreground: '#212121',
      background: '#FFFFFF',
      size: 'normal',
    },
  ];

  assert.deepEqual(checkContrast(pairs), []);
});

test('a pair that does not reach the ratio that its text needs is a failure with the numbers', () => {
  const pairs: ColourPair[] = [
    {
      name: 'the accent on the panel',
      foreground: '#FF6F00',
      background: '#FAFAFA',
      size: 'normal',
    },
  ];

  const failures = checkContrast(pairs);

  assert.equal(failures.length, 1);
  assert.equal(failures[0].name, 'the accent on the panel');
  assert.equal(failures[0].ratio, 2.67);
  assert.equal(failures[0].required, 4.5);
});

test('a large text needs less than an ordinary text of the same colours', () => {
  const foreground = '#CC5900';
  const background = '#FAFAFA';

  const ordinary = checkContrast([
    { name: 'the ordinary text', foreground, background, size: 'normal' },
  ]);
  const large = checkContrast([{ name: 'the large text', foreground, background, size: 'large' }]);

  assert.equal(ordinary.length, 1);
  assert.equal(large.length, 0);
});

test('the mixture of two colours is the colour that is on top', () => {
  assert.equal(blend('#FFFFFF', '#000000', 0), '#000000');
  assert.equal(blend('#FFFFFF', '#000000', 1), '#FFFFFF');
  assert.equal(blend('#FFFFFF', '#000000', 0.5), '#808080');
});

test('the pairs of the design system are read from the tokens and they cover the two themes', () => {
  const pairs = designSystemPairs();

  assert.ok(pairs.length > 0);

  for (const pair of pairs) {
    assert.ok(pair.name.length > 0);
    assert.match(pair.foreground, /^#[0-9A-F]{6}$/);
    assert.match(pair.background, /^#[0-9A-F]{6}$/);
  }

  const light = pairs.filter((pair) => pair.name.includes('the light theme'));
  const dark = pairs.filter((pair) => pair.name.includes('the dark theme'));

  assert.ok(light.length > 0);
  assert.ok(dark.length > 0);
});

test('the design system of today does not reach the ratio that its text needs, and the rule says where', () => {
  const failures = checkContrast(designSystemPairs());

  // The state of the site on 2026-12-22: the orange of the site and the
  // muted text of the site do not reach the ratio that their text needs.
  // The fix of it is the task M22.02, and this test is what becomes green
  // then.
  assert.equal(failures.length, 8);

  const accent = failures.filter((failure) => failure.name.startsWith('the accent'));

  assert.ok(accent.length > 0);
  assert.equal(
    accent.some(
      (failure) => failure.name === 'the accent on the panel of the cards in the light theme'
    ),
    true
  );
});
