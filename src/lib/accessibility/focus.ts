/**
 * The rule of the focus.
 *
 * A person who uses the keyboard has to see where they are. The browser
 * draws a focus when nothing stops it, and the site stops it in a few
 * places: `focus:outline-none` and `focus-visible:outline-none` take the
 * outline away, and the ring that is put in its place has to be seen.
 *
 * The rule is on the source, and it says three things:
 *
 * - the stylesheets of the site declare **one** focus that is seen, so that
 *   the focus of the site is the same everywhere and it is not the business
 *   of a component to draw it
 * - an element that takes the focus away replaces it with an indicator that
 *   is seen
 * - the colour of the indicator is a colour of the design system, and the
 *   theme of Tailwind knows that colour, so that the class of it exists and
 *   is drawn
 *
 * The last point is not a detail. The theme of the site knows two colours
 * today — the background and the foreground — and the components ask for
 * rings of colours that the theme does not know, so the class of them is not
 * generated and the ring that was asked for is not the ring that is drawn.
 */

import { tokens } from '../../../design/tokens.ts';
import {
  findFocusRemovals,
  findVisibleFocusRules,
  readThemeColours,
  type FocusRemoval,
  type SourceFile,
} from './source.ts';

/**
 * What a failure of the rule of the focus is.
 */
export type FocusFailureKind =
  /** The stylesheets of the site do not declare a focus that is seen. */
  | 'no-focus-rule-in-the-site'
  /** The focus is taken away and nothing that is seen replaces it. */
  | 'focus-removed-without-indicator'
  /** The indicator of the focus is too faint to be seen. */
  | 'focus-indicator-not-seen'
  /** The class of the indicator is not generated, because the theme does not know the colour. */
  | 'focus-colour-not-generated'
  /** The focus of the site is not one of the colours of the design system. */
  | 'focus-colour-not-in-the-design-system';

/**
 * A failure of the rule of the focus.
 */
export interface FocusFailure {
  /** The file where the failure is, or an empty string when it is the site itself. */
  file: string;
  /** The line where the failure is. */
  line: number;
  /** What the failure is. */
  kind: FocusFailureKind;
  /** What the rule says about it. */
  note: string;
}

/**
 * The colours of the design system of the site.
 */
const DESIGN_SYSTEM_COLOURS: string[] = Object.keys(tokens.colors);

/**
 * The classes of a line that draw a ring.
 */
const RING_CLASS = /^(focus|focus-visible):ring-([a-z][a-z0-9-]*?)(\/(\d+))?$/;

/**
 * The classes of a ring that are not a colour.
 *
 * The width of the ring is a number, the offset of it is an offset, and
 * `inset` is a way of drawing it. None of them is a colour, and none of them
 * says anything about the colour of the focus.
 */
const RING_NOT_A_COLOUR = [
  /^(focus|focus-visible):ring-\d+$/,
  /^(focus|focus-visible):ring-offset-/,
  /^(focus|focus-visible):ring-inset$/,
];

/**
 * Whether a class of a line draws a ring that has a colour.
 *
 * @param className The class of the line.
 * @returns Whether the class is a ring with a colour.
 */
function isRingWithColour(className: string): boolean {
  return !RING_NOT_A_COLOUR.some((pattern) => pattern.test(className));
}

/**
 * The classes of a line that draw an indicator of the focus.
 */
function isIndicator(classes: string[]): boolean {
  return classes.some((className) =>
    FOCUS_INDICATOR_PATTERNS.some((pattern) => pattern.test(className))
  );
}

/**
 * The classes that draw an indicator of the focus.
 *
 * A ring of a width is an indicator, even when it has no colour of its own:
 * the ring is drawn in the colour of the text of the element. The offset of
 * the ring and the way of drawing it are not indicators.
 */
const FOCUS_INDICATOR_PATTERNS = [
  /^(focus|focus-visible):ring-(?!offset-|inset$)/,
  /^(focus|focus-visible):outline-(?!none|hidden)/,
  /^(focus|focus-visible):shadow-/,
];

/**
 * Checks the focus of the site.
 *
 * @param files The files of the site.
 * @param stylesheets The stylesheets of the site.
 * @returns The failures of the rule.
 */
export function checkFocus(files: SourceFile[], stylesheets: SourceFile[]): FocusFailure[] {
  const failures: FocusFailure[] = [];

  const visibleFocusRules = findVisibleFocusRules(stylesheets);

  if (visibleFocusRules.length === 0) {
    failures.push({
      file: '',
      line: 0,
      kind: 'no-focus-rule-in-the-site',
      note:
        'The stylesheets of the site do not declare a focus that is seen. The focus of the site ' +
        'is one rule of one stylesheet, and it is an outline of at least two pixels.',
    });
  }

  const themeColours = readThemeColours(stylesheets);
  const removals = findFocusRemovals(files);

  for (const removal of removals) {
    failures.push(...checkRemoval(removal, themeColours));
  }

  return failures;
}

/**
 * Checks one place where the focus is removed.
 *
 * @param removal The place where the focus is removed.
 * @param themeColours The colours that the theme of Tailwind knows.
 * @returns The failures of that place.
 */
function checkRemoval(removal: FocusRemoval, themeColours: string[]): FocusFailure[] {
  const failures: FocusFailure[] = [];

  if (!isIndicator(removal.classes)) {
    failures.push({
      file: removal.file,
      line: removal.line,
      kind: 'focus-removed-without-indicator',
      note:
        'The focus is taken away and nothing that is seen replaces it. The focus of the site ' +
        'is one rule of the stylesheet, and a component does not have to draw it.',
    });

    return failures;
  }

  for (const className of removal.classes) {
    if (!isRingWithColour(className)) {
      continue;
    }

    const ring = className.match(RING_CLASS);

    if (!ring) {
      continue;
    }

    const [, , colour, , opacity] = ring;

    if (opacity !== undefined && Number(opacity) < 100) {
      failures.push({
        file: removal.file,
        line: removal.line,
        kind: 'focus-indicator-not-seen',
        note:
          `The ring of the focus is at ${opacity} of its colour, and a focus at that strength ` +
          'is not seen. The indicator of the focus is the colour of the site and nothing else.',
      });
    }

    if (!DESIGN_SYSTEM_COLOURS.includes(colour)) {
      failures.push({
        file: removal.file,
        line: removal.line,
        kind: 'focus-colour-not-in-the-design-system',
        note:
          `The focus is drawn with \`${colour}\`, which is not a colour of the design system. ` +
          'The focus of the site is one colour, and it is a colour of the design system.',
      });

      continue;
    }

    if (!themeColours.includes(colour)) {
      failures.push({
        file: removal.file,
        line: removal.line,
        kind: 'focus-colour-not-generated',
        note:
          `The focus is drawn with \`${colour}\`, and the theme of the site does not know that ` +
          `colour, so the class \`ring-${colour}\` is not generated and the ring that was asked ` +
          'for is not the ring that is drawn.',
      });
    }
  }

  return failures;
}
