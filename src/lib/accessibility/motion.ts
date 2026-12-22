/**
 * The rule of the motion.
 *
 * A visitor who asked the operating system for no motion gets no motion.
 * The site honours it in its stylesheets, and the rule holds that: every
 * animation and every transition that a stylesheet declares has to be turned
 * off by a rule of the reduced motion.
 *
 * The motion of the components that use the library of the animation is not
 * in the stylesheets. It is in the components, and a component that animates
 * has to ask the system. The rule holds that as well: a file that animates
 * with the motion of the site asks the system about the reduced motion.
 *
 * The two parts of the rule are the two ways a motion can be written in a
 * website, and neither of them is left to the memory of a developer.
 */

import { findModuleSpecifiers } from '../performance/moduleImports.ts';
import { readCssBlocks, type SourceFile } from './source.ts';

/**
 * What a failure of the rule of the motion is.
 */
export type MotionFailureKind =
  /** An animation of a stylesheet is not turned off when the reader asks for no motion. */
  | 'animation-not-reduced'
  /** A transition of a stylesheet is not turned off when the reader asks for no motion. */
  | 'transition-not-reduced'
  /** A component that animates does not ask the system about the reduced motion. */
  | 'component-does-not-ask-the-system';

/**
 * A failure of the rule of the motion.
 */
export interface MotionFailure {
  /** The file where the failure is. */
  file: string;
  /** The line where the failure is, or 0 when the failure is of a file. */
  line: number;
  /** What the failure is. */
  kind: MotionFailureKind;
  /** What the rule says about it. */
  note: string;
}

/**
 * The module of the site where the library of the animation enters it.
 */
const MOTION_MODULE = 'components/motion';

/**
 * The way of asking the system about the reduced motion.
 *
 * The module of the motion of the site offers it, and a component that
 * animates uses it.
 */
const REDUCED_MOTION_IMPORT = 'useReducedMotion';

/**
 * The classes of a selector of a stylesheet.
 *
 * @param selector The selector, as it is written in the file.
 * @returns The classes of the selector.
 */
function readSelectorClasses(selector: string): string[] {
  return [...selector.matchAll(/\.([a-zA-Z0-9_-]+)/g)].map((match) => match[1]);
}

/**
 * Checks the motion of the stylesheets of the site.
 *
 * @param stylesheets The stylesheets of the site.
 * @returns The failures of the rule.
 */
export function checkStylesheetMotion(stylesheets: SourceFile[]): MotionFailure[] {
  const failures: MotionFailure[] = [];

  for (const stylesheet of stylesheets) {
    const blocks = readCssBlocks(stylesheet.source);

    const reducedAnimations = new Set<string>();
    const reducedTransitions = new Set<string>();

    for (const block of blocks) {
      if (!block.reducedMotion) {
        continue;
      }

      if (/animation\s*:\s*none/.test(block.declarations)) {
        for (const className of readSelectorClasses(block.selector)) {
          reducedAnimations.add(className);
        }
      }

      if (/transition\s*:\s*none/.test(block.declarations)) {
        for (const className of readSelectorClasses(block.selector)) {
          reducedTransitions.add(className);
        }
      }
    }

    for (const block of blocks) {
      if (block.reducedMotion) {
        continue;
      }

      const classes = readSelectorClasses(block.selector);

      if (classes.length === 0) {
        continue;
      }

      if (/(^|[\s;])animation(-name)?\s*:/.test(block.declarations)) {
        const covered = classes.every((className) => reducedAnimations.has(className));

        if (!covered) {
          failures.push({
            file: stylesheet.file,
            line: block.line,
            kind: 'animation-not-reduced',
            note:
              `The animation of \`${block.selector}\` is not turned off when the reader asks for ` +
              'no motion.',
          });
        }
      }

      if (/(^|[\s;])transition\s*:/.test(block.declarations)) {
        const covered = classes.every((className) => reducedTransitions.has(className));

        if (!covered) {
          failures.push({
            file: stylesheet.file,
            line: block.line,
            kind: 'transition-not-reduced',
            note:
              `The transition of \`${block.selector}\` is not turned off when the reader asks for ` +
              'no motion.',
          });
        }
      }
    }
  }

  return failures;
}

/**
 * Checks the motion of the components of the site.
 *
 * @param files The files of the site.
 * @returns The failures of the rule.
 */
export function checkComponentMotion(files: SourceFile[]): MotionFailure[] {
  const failures: MotionFailure[] = [];

  for (const file of files) {
    const specifiers = findModuleSpecifiers(file.source);

    const usesMotion = specifiers.static.some((specifier) => specifier.includes(MOTION_MODULE));

    if (!usesMotion) {
      continue;
    }

    if (file.source.includes(REDUCED_MOTION_IMPORT)) {
      continue;
    }

    failures.push({
      file: file.file,
      line: 0,
      kind: 'component-does-not-ask-the-system',
      note:
        'The component animates and it does not ask the system about the reduced motion. A ' +
        'visitor who asked for no motion gets no motion.',
    });
  }

  return failures;
}
