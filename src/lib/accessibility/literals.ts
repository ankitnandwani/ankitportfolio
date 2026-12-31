/**
 * The rule of the colours that are written a second time.
 *
 * A colour of the design system is written in one place, the tokens of the
 * site, and a component reads it from there. A component that writes a colour
 * of the design system as a value has a colour that the design system cannot
 * change in one place, and a colour that the design system cannot change is a
 * colour that nobody can read.
 *
 * The rule is about the colours that the milestone M22 moved: the accent of
 * the site, the accent that carries a text, and the muted text.
 *
 * - The accent is the colour of the site. It is the border of the cards and
 *   the badge of the featured work, and it is never a text: it is 2.67 on the
 *   panel of the cards
 * - The accentText is the orange of the same family that carries a text
 * - The muted text is the text of the small words, of the placeholders and of
 *   the counters
 *
 * The rule reads the source of the components and finds these colours written
 * as values in them. The files are given to the rule by the caller: a rule
 * does not walk the repository by itself, so that a test can give it what it
 * needs.
 */

import { tokens } from '../../../design/tokens.ts';
import { darkTheme } from '../../../design/themes/dark.ts';
import type { SourceFile } from './source.ts';

/**
 * A colour of the design system.
 */
export interface DesignColour {
  /** The name of the colour, as it is written in the message of the failure. */
  name: string;
  /** The value of the colour. */
  colour: string;
}

/**
 * A place of the source where a colour of the design system is written.
 */
export interface ColourLiteral {
  /** The file where it is. */
  file: string;
  /** The line where it is. */
  line: number;
  /** The colour that is written there. */
  colour: string;
  /** The name of the colour of the design system. */
  name: string;
  /** What the rule says about it. */
  note: string;
}

/**
 * The colours of the design system that the rule holds.
 *
 * The two themes have colours of their own, and the values that the site had
 * before the task M22.02 are in the list as well: a colour of before that
 * comes back is a failure of the rule, and the rule says which one it is.
 */
export function heldColours(): DesignColour[] {
  const colours: DesignColour[] = [
    { name: 'the accent of the site', colour: tokens.colors.accent },
    { name: 'the accent text of the site', colour: tokens.colors.accentText },
    { name: 'the muted text of the site', colour: tokens.colors.mutedForeground },
    { name: 'the accent of the dark theme', colour: darkTheme.colors.accent },
    { name: 'the accent text of the dark theme', colour: darkTheme.colors.accentText },
    { name: 'the muted text of the dark theme', colour: darkTheme.colors.mutedForeground },
    {
      name: 'the muted text of the site before the task M22.02',
      colour: '#757575',
    },
    {
      name: 'the placeholder colour of the site before the task M22.02',
      colour: '#9E9E9E',
    },
  ];

  const seen = new Set<string>();

  return colours.filter((entry) => {
    if (seen.has(entry.colour)) {
      return false;
    }

    seen.add(entry.colour);

    return true;
  });
}

/**
 * Finds the colours of the design system that are written in the source of
 * the components.
 *
 * @param files The files of the site.
 * @returns The places where a colour of the design system is written.
 */
export function findColourLiterals(files: SourceFile[]): ColourLiteral[] {
  const literals: ColourLiteral[] = [];
  const colours = heldColours();

  for (const file of files) {
    const lines = file.source.split('\n');

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];

      for (const entry of colours) {
        const pattern = new RegExp(`#${entry.colour.slice(1)}(?![0-9a-fA-F])`, 'gi');

        if (!pattern.test(line)) {
          continue;
        }

        literals.push({
          file: file.file,
          line: index + 1,
          colour: entry.colour,
          name: entry.name,
          note:
            `${entry.name} is written as a value here. A colour of the design system is ` +
            'written in the tokens of the site, and a component reads it from there.',
        });
      }
    }
  }

  return literals;
}

/**
 * Checks the source of the components against the colours of the design
 * system.
 *
 * @param files The files of the site.
 * @returns The places where a colour of the design system is written.
 */
export function checkColourLiterals(files: SourceFile[]): ColourLiteral[] {
  return findColourLiterals(files);
}
