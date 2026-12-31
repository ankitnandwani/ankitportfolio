import assert from 'node:assert/strict';
import test from 'node:test';

import { blend, contrastRatio, readableOn, relativeLuminance, writeHex } from './contrast.ts';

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

test('the mixture of two colours is the colour that is on top', () => {
  assert.equal(blend('#FFFFFF', '#000000', 0), '#000000');
  assert.equal(blend('#FFFFFF', '#000000', 1), '#FFFFFF');
  assert.equal(blend('#FFFFFF', '#000000', 0.5), '#808080');
});

test('a colour that is not a colour of six digits is an error', () => {
  assert.throws(() => relativeLuminance('#FFF'));
  assert.throws(() => relativeLuminance('rebeccapurple'));
});

test('the three parts of a colour are written back the way they are read', () => {
  assert.equal(writeHex([255, 111, 0]), '#FF6F00');
});

test('the colour of a text is the one of the candidates that stands the best on the background', () => {
  const background = '#FF6F00';

  // The white on the orange of the site was 2.79 and the near black on it is
  // 5.77, so the near black is the one that can be read.
  assert.equal(readableOn(background, ['#FFFFFF', '#212121']), '#212121');
  assert.ok(contrastRatio(readableOn(background, ['#FFFFFF', '#212121']), background) >= 4.5);
});

test('the colour of a text on a colour of the design system is never a failure', () => {
  const colours = ['#0D47A1', '#FFFFFF', '#F5F5F5', '#212121', '#6B6B6B', '#FF6F00', '#B34E00'];

  for (const colour of colours) {
    const text = readableOn(colour, ['#212121', '#FFFFFF']);

    assert.ok(
      contrastRatio(text, colour) >= 4.5,
      `the text of the badge on ${colour} is ${contrastRatio(text, colour).toFixed(2)}`
    );
  }
});
