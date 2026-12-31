/**
 * The rule of the contrast.
 *
 * A text that cannot be read is a text that is not there, and WCAG 2.2 asks
 * for a ratio of 4.5 between a text of the ordinary size and the surface it
 * stands on, and a ratio of 3 for a text of the large size.
 *
 * The rule is a computation, and the computation is in
 * `design/contrast.ts`: the relative luminance and the ratio are twenty lines,
 * they are the same in every implementation, and the repository does not take a
 * dependency for them. The rule reads the pairs of the design system and
 * checks them.
 *
 * The pairs of the design system are read from the tokens of the site, so
 * that the rule follows the colours when they change. The surfaces are the
 * ones the site paints on: the background of the page, the surface of the
 * design system, and the panel of the cards of the site.
 *
 * There are two kinds of pairs. The first one is a text of the design system
 * on a surface of the site: the text, the muted text, the accent as a text
 * and the primary. The second one is a text on a filled colour of the design
 * system: the badge of the cards of the projects and of the achievements, and
 * the badge of the design system, which paints any colour of the design
 * system. The colour that is written on a filled colour is the one of the two
 * colours of the theme that can be read on it, and that is the rule the
 * components follow.
 *
 * The rule of the focus and the rule of the motion are in the same folder,
 * and the three of them are read by the tests of the repository.
 */

import { tokens } from '../../../design/tokens.ts';
import { darkTheme } from '../../../design/themes/dark.ts';
import { textOn } from '../../../design/themes/colours.ts';
import { blend, contrastRatio, relativeLuminance, writtenRatio } from '../../../design/contrast.ts';

export { blend, contrastRatio, relativeLuminance, writtenRatio };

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
      { name: 'the light theme' as const, colours: light },
      { name: 'the dark theme' as const, colours: dark },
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
        name: `the accent text on ${surface.name} in ${theme.name}`,
        foreground: theme.colours.accentText,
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

  // The filled colours of the design system: the badge of the cards of the
  // projects and of the achievements, and the badge of the design system,
  // which paints any colour of the design system.
  for (const theme of [
    { name: 'the light theme' as const, colours: light },
    { name: 'the dark theme' as const, colours: dark },
  ]) {
    for (const [name, colour] of Object.entries(theme.colours)) {
      pairs.push({
        name: `the text of the badge on the ${name} in ${theme.name}`,
        foreground: textOn(colour, theme.colours),
        background: colour,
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
        ratio: writtenRatio(ratio),
        required,
        size: pair.size,
        note:
          `the contrast is ${writtenRatio(ratio)} and the text of this size needs ${required}. ` +
          'A text that cannot be read is a text that is not there.',
      });
    }
  }

  return failures;
}
