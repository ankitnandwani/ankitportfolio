/**
 * The arithmetic of the colours of the design system.
 *
 * The relative luminance and the ratio of contrast are the same in every
 * implementation, they are twenty lines, and the repository does not take a
 * dependency for them.
 *
 * The arithmetic is here and not in the rule of the contrast of
 * `src/lib/accessibility/contrast.ts`, because the rule reads the pairs of the
 * design system and the components that paint a colour need the arithmetic as
 * well. The badge of the design system chooses the colour of its text with
 * it, and the choice has to be the same choice in the component and in the
 * rule that holds it.
 */

/**
 * The three parts of a colour, from 0 to 255.
 */
export type Rgb = [number, number, number];

/**
 * The ratio that a text of the ordinary size needs, the one of WCAG 2.2.
 */
export const ORDINARY_TEXT_RATIO = 4.5;

/**
 * Reads the colour of a hexadecimal colour of six digits.
 *
 * @param colour The colour, with or without the `#`.
 * @returns The three parts of the colour, from 0 to 255.
 * @throws When the colour is not a colour of six digits.
 */
export function readHex(colour: string): Rgb {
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
export function writeHex(parts: Rgb): string {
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
 * The ratio of contrast as the tool of Lighthouse writes it.
 *
 * The tool cuts the third decimal off, and so does the rule: a ratio of 4.22
 * is a failure of a text that needs 4.5, and the ratio of 4.50 that the
 * third decimal would have reached is not a failure.
 *
 * @param ratio The ratio that was measured.
 * @returns The ratio with two decimals.
 */
export function writtenRatio(ratio: number): number {
  return Math.floor(ratio * 100) / 100;
}

/**
 * The colour of the candidates that stands the best on a colour.
 *
 * It is the rule of the badge of the design system: the badge can paint any
 * colour of the design system, and the text that is written on it is the one
 * of the two colours of the theme that can be read on it.
 *
 * @param background The colour that the text stands on.
 * @param candidates The colours that the text can be.
 * @returns The candidate that stands the best on the background.
 */
export function readableOn(background: string, candidates: string[]): string {
  let best = candidates[0];
  let bestRatio = 0;

  for (const candidate of candidates) {
    const ratio = contrastRatio(candidate, background);

    if (ratio > bestRatio) {
      best = candidate;
      bestRatio = ratio;
    }
  }

  return best;
}
