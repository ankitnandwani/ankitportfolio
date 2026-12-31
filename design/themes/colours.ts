/**
 * The colours of a theme, asked by the name of the theme.
 *
 * The components that are handed the name of a theme, and not the tokens of
 * it, read the colours of that theme here. It is the one place where the name
 * of a theme becomes the colours of that theme, so that a component never
 * writes a colour of the site a second time.
 *
 * The rule of the text that stands on a filled colour is here as well, because
 * the badge of the design system paints any colour of the design system and
 * the rule that holds it has to be the same rule.
 */

import { readableOn } from '../contrast.ts';
import { lightTheme } from './light.ts';
import { darkTheme } from './dark.ts';

/**
 * The name of a theme of the site.
 */
export type ThemeName = 'light' | 'dark';

/**
 * The colours of a theme that a text can be written in.
 *
 * Every theme has a text and a background, and those are the two colours that
 * a text can be written in.
 */
export interface ThemeColours {
  /** The colour of the text of the theme. */
  text: string;
  /** The colour of the background of the theme. */
  background: string;
}

/**
 * The colours of a theme.
 *
 * @param theme The name of the theme.
 * @returns The colours of that theme.
 */
export function coloursOf(theme: ThemeName) {
  return theme === 'dark' ? darkTheme.colors : lightTheme.colors;
}

/**
 * The colours that a text can be written in on a filled colour of a theme.
 *
 * They are the two colours that the theme carries: the text of the theme and
 * the background of the theme. A filled colour of the design system takes
 * the one of the two that can be read on it.
 *
 * @param colours The colours of the theme.
 * @returns The colours that the text can be.
 */
export function textCandidatesOf(colours: ThemeColours): string[] {
  return [colours.text, colours.background];
}

/**
 * The colour of a text that is written on a filled colour of a theme.
 *
 * The white on the orange of the site was 2.79, where a text of the ordinary
 * size needs 4.5. The colour that is written on a filled colour is the one of
 * the two colours of the theme that can be read on it.
 *
 * @param background The colour that the text stands on.
 * @param colours The colours of the theme.
 * @returns The colour of the text.
 */
export function textOn(background: string, colours: ThemeColours): string {
  return readableOn(background, textCandidatesOf(colours));
}
