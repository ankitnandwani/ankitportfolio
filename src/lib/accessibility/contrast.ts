/**
 * The rule of the contrast.
 *
 * A text that cannot be read is a text that is not there, and WCAG 2.2 asks
 * for a ratio of 4.5 between a text of the ordinary size and the surface it
 * stands on, and a ratio of 3 for a text of the large size.
 *
 * The rule is a computation, and the computation is in this file: the
 * relative luminance and the ratio are twenty lines, they are the same in
 * every implementation, and the repository does not take a dependency for
 * them.
 *
 * The pairs of the design system are read from the tokens of the site, so
 * that the rule follows the colours when they change. The surfaces are the
 * ones the site paints on: the background of the page, the surface of the
 * design system, and the panel of the cards of the site.
 *
 * The rule of the focus and the rule of the motion are in the same folder,
 * and the three of them are read by the tests of the repository.
 */

import { tokens } from '../../../design/tokens.ts';
import { darkTheme } from '../../../design/themes/dark.ts';

/**
 * The size of a text, and the ratio that WCAG 2.2 asks of it.
 *
 * - `normal` is a text under 24 pixels, or under 18.66 pixels when it is
 *   bold. It needs a ratio of 4.5
 * - `large` is a text of 24 pixels or more, or of 18.66 pixels or more when
 *   it is bold. It needs a ratio of 3
 */
export type TextSize = 'normal' | 'large';

/**
 * A pair of the colours of the design system, and the text that stands on
 * them.
 */
export interface ColourPair {
  /** The name of the pair, as it is written in the message of the failure. */
  name: string;
  /** The colour of the text. */
  foreground: string;
  /** The colour that the text stands on. */
  background: string;
  /** The size of the text. */
  size: TextSize;
}

/**
 * A pair of the colours that does not reach the ratio that its text needs.
 */
export interface ContrastFailure {
  /** The name of the pair. */
  name: string;
  /** The colour of the text. */
  foreground: string;
  /** The colour that the text stands on. */
  background: string;
  /** The ratio that was measured, with two decimals. */
  ratio: number;
  /** The ratio that the text needs. */
  required: number;
  /** The size of the text. */
  size: TextSize;
  /** What the rule says about it. */
  note: string;
}

/**
 * The colour of the panel of the cards of the site in the light theme.
 *
 * It is the `bg-zinc-50` of the panels of the cards of the projects and of
 * the achievements, and it is the surface that the orange of the design
 * system is written on.
 */
const PANEL_LIGHT = '#FAFAFA';

/**
 * The colour of the panel of the cards of the site in the dark theme.
 *
 * It is the `dark:bg-zinc-900/50` of the panels, which is half of the colour
 * of the zinc over the background of the card.
 */
const PANEL_DARK = blend('#18181B', darkTheme.colors.background, 0.5);

/**
 * Reads the colour of a hexadecimal colour of six digits.
 *
 * @param colour The colour, with or without the `#`.
 * @returns The three parts of the colour, from 0 to 255.
 * @throws When the colour is not a colour of six digits.
 */
function readHex(colour: string): [number, number, number] {
  const hex = colour.trim().replace('#', '');

  if (!/^[0-9a-fA-F]{6}$/.test(hex)) {
    throw new Error(`Not a colour of six digits: ${colour}`);
  }

  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16),
  ];
}

/**
 * Writes a colour of three parts.
 *
 * @param parts The three parts of the colour, from 0 to 255.
 * @returns The colour, in the way it is written in the tokens of the site.
 */
function writeHex(parts: [number, number, number]): string {
  const hex = parts.map((part) => Math.round(part).toString(16).padStart(2, '0')).join('');

  return `#${hex.toUpperCase()}`;
}

/**
 * Mixes two colours, the first one over the second one.
 *
 * It is the rule of the colours that are see-through: a panel of half of the
 * colour of the zinc over the background of the card is the colour that the
 * text stands on.
 *
 * @param foreground The colour that is on top.
 * @param background The colour that is under it.
 * @param alpha How much of the foreground is there, from 0 to 1.
 * @returns The colour of the mixture.
 */
export function blend(foreground: string, background: string, alpha: number): string {
  const top = readHex(foreground);
  const bottom = readHex(background);

  return writeHex([
    top[0] * alpha + bottom[0] * (1 - alpha),
    top[1] * alpha + bottom[1] * (1 - alpha),
    top[2] * alpha + bottom[2] * (1 - alpha),
  ]);
}

/**
 * The relative luminance of a colour, the way WCAG 2.2 defines it.
 *
 * @param colour The colour, with or without the `#`.
 * @returns The luminance, from 0 (black) to 1 (white).
 */
export function relativeLuminance(colour: string): number {
  const parts = readHex(colour);

  const channels = parts.map((part) => {
    const value = part / 255;

    return value <= 0.03928 ? value / 12.92 : Math.pow((value + 0.055) / 1.055, 2.4);
  });

  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

/**
 * The contrast of two colours.
 *
 * @param foreground The colour of the text.
 * @param background The colour that the text stands on.
 * @returns The ratio, from 1 to 21.
 */
export function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);

  const lighter = Math.max(first, second);
  const darker = Math.min(first, second);

  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * The ratio that a text of the given size needs.
 *
 * @param size The size of the text.
 * @returns The ratio that WCAG 2.2 asks of it.
 */
export function requiredRatio(size: TextSize): number {
  return size === 'large' ? 3 : 4.5;
}

/**
 * The pairs of the colours of the design system that carry a text.
 *
 * The colours are the tokens of the site and the themes, and the surfaces are
 * the ones the site paints on.
 */
export function designSystemPairs(): ColourPair[] {
  const light = tokens.colors;
  const dark = darkTheme.colors;

  const pairs: ColourPair[] = [];

  const surfaces: { name: string; light: string; dark: string }[] = [
    { name: 'the background of the page', light: light.background, dark: dark.background },
    { name: 'the surface of the design system', light: light.surface, dark: dark.surface },
    { name: 'the panel of the cards', light: PANEL_LIGHT, dark: PANEL_DARK },
  ];

  for (const surface of surfaces) {
    for (const theme of [
      { name: 'the light theme', colours: light },
      { name: 'the dark theme', colours: dark },
    ]) {
      const background = theme.name === 'the light theme' ? surface.light : surface.dark;

      pairs.push({
        name: `the text on ${surface.name} in ${theme.name}`,
        foreground: theme.colours.text,
        background,
        size: 'normal',
      });

      pairs.push({
        name: `the muted text on ${surface.name} in ${theme.name}`,
        foreground: theme.colours.mutedForeground,
        background,
        size: 'normal',
      });

      pairs.push({
        name: `the accent on ${surface.name} in ${theme.name}`,
        foreground: theme.colours.accent,
        background,
        size: 'normal',
      });

      pairs.push({
        name: `the primary on ${surface.name} in ${theme.name}`,
        foreground: theme.colours.primary,
        background,
        size: 'normal',
      });
    }
  }

  return pairs;
}

/**
 * Checks the pairs of the colours against the ratio that their text needs.
 *
 * @param pairs The pairs to check.
 * @returns The pairs that do not reach the ratio that their text needs.
 */
export function checkContrast(pairs: ColourPair[]): ContrastFailure[] {
  const failures: ContrastFailure[] = [];

  for (const pair of pairs) {
    const required = requiredRatio(pair.size);
    const ratio = contrastRatio(pair.foreground, pair.background);

    if (ratio < required) {
      failures.push({
        name: pair.name,
        foreground: pair.foreground,
        background: pair.background,
        ratio: Number(ratio.toFixed(2)),
        required,
        size: pair.size,
        note:
          `the contrast is ${ratio.toFixed(2)} and the text of this size needs ${required}. ` +
          'A text that cannot be read is a text that is not there.',
      });
    }
  }

  return failures;
}
