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

test('every pair of the design system that carries a text reaches the ratio that its text needs', () => {
  const failures = checkContrast(designSystemPairs());

  // The state of the site on 2026-12-22: the orange of the site and the muted
  // text of the site did not reach the ratio that their text needs, and the
  // eight pairs of the rule were the proof of it. The fix of them is the task
  // M22.02, and this test is what became green then.
  assert.deepEqual(
    failures.map(
      (failure) =>
        `${failure.name}: ${failure.foreground} on ${failure.background} is ${failure.ratio}`
    ),
    []
  );
});

test('the pairs of the design system cover the two themes and the badge of every colour', () => {
  const pairs = designSystemPairs();

  assert.ok(pairs.some((pair) => pair.name.includes('the light theme')));
  assert.ok(pairs.some((pair) => pair.name.includes('the dark theme')));
  assert.ok(
    pairs.some((pair) => pair.name === 'the text of the badge on the accent in the light theme')
  );
  assert.ok(
    pairs.some((pair) => pair.name === 'the text of the badge on the accentText in the light theme')
  );
  assert.ok(
    pairs.some(
      (pair) => pair.name === 'the accent text on the panel of the cards in the light theme'
    )
  );
});

test('the colours of the site of before the task M22.02 are a failure of the rule, and the rule names them', () => {
  const failures = checkContrast([
    {
      name: 'the muted text of the site on the surface',
      foreground: '#757575',
      background: '#F5F5F5',
      size: 'normal',
    },
    {
      name: 'the accent of the site on the panel of the cards',
      foreground: '#FF6F00',
      background: '#FAFAFA',
      size: 'normal',
    },
    {
      name: 'the white text on the badge of the accent',
      foreground: '#FFFFFF',
      background: '#FF6F00',
      size: 'normal',
    },
  ]);

  assert.equal(failures.length, 3);
  assert.equal(failures[0].name, 'the muted text of the site on the surface');
  assert.equal(failures[0].ratio, 4.22);
  assert.equal(failures[1].name, 'the accent of the site on the panel of the cards');
  assert.equal(failures[1].ratio, 2.67);
  assert.equal(failures[2].name, 'the white text on the badge of the accent');
  assert.equal(failures[2].ratio, 2.79);
});
