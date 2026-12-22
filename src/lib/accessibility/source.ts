/**
 * The reading of the source of the site, shared by the rules of the
 * accessibility.
 *
 * The rules of the accessibility are rules on the source: the focus is in
 * the classes of the components and in the stylesheets, and the motion is in
 * the stylesheets and in the components that ask the system about it. The
 * reading of that source is here, so that the two rules of the focus and of
 * the motion read it the same way.
 *
 * The reading is done on the text of the files, and the files are given to
 * the rules by the caller: a rule does not walk the repository by itself, so
 * that a test can give it what it needs.
 */

/**
 * A file of the site, with its source.
 */
export interface SourceFile {
  /** The path of the file, relative to the root of the repository. */
  file: string;
  /** The text of the file. */
  source: string;
}

/**
 * A block of a stylesheet.
 */
export interface CssBlock {
  /** The selector of the block, as it is written in the file. */
  selector: string;
  /** The declarations of the block. */
  declarations: string;
  /** Whether the block is inside a rule of the reduced motion. */
  reducedMotion: boolean;
  /** The line where the block starts. */
  line: number;
}

/**
 * Removes the comments of a stylesheet.
 *
 * The comments of the site are written above the rules they talk about, and
 * a comment is not a selector. The lines are kept, so that the line of a
 * rule is the line it is written on.
 *
 * @param source The text of the stylesheet.
 * @returns The stylesheet without its comments.
 */
export function stripCssComments(source: string): string {
  return source.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
}

/**
 * Reads the blocks of a stylesheet.
 *
 * The reading knows the rules that hold other rules, because the rule of the
 * reduced motion of PRD §131 holds the rules that turn the motion off.
 *
 * @param source The text of the stylesheet.
 * @returns The blocks of the stylesheet, in the order they are written.
 */
export function readCssBlocks(source: string): CssBlock[] {
  const blocks: CssBlock[] = [];
  const stack: { selector: string; reduced: boolean; start: number; line: number }[] = [];

  const text = stripCssComments(source);

  let buffer = '';
  let line = 1;
  let bufferLine = 1;

  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];

    if (character === '\n') {
      line += 1;
      buffer += character;
      continue;
    }

    if (character === '{') {
      const selector = buffer.trim();
      const parent = stack[stack.length - 1];

      stack.push({
        selector,
        reduced: (parent?.reduced ?? false) || /prefers-reduced-motion/.test(selector),
        start: index + 1,
        line: bufferLine,
      });

      buffer = '';
      bufferLine = line;
      continue;
    }

    if (character === '}') {
      const frame = stack.pop();

      if (frame) {
        blocks.push({
          selector: frame.selector,
          declarations: source.slice(frame.start, index),
          reducedMotion: frame.reduced,
          line: frame.line,
        });
      }

      buffer = '';
      bufferLine = line;
      continue;
    }

    if (buffer === '' && !/\s/.test(character)) {
      bufferLine = line;
    }

    buffer += character;
  }

  return blocks;
}

/**
 * The classes of a line of the source.
 *
 * The classes of the site are written in a `className`, and the line of a
 * `className` holds all of them. The reading takes every word of the line
 * that looks like a class, so that a class of a template of Tailwind is
 * found the same way whether it is written in a string or in a template.
 *
 * @param line The line of the source.
 * @returns The classes of the line.
 */
export function readClasses(line: string): string[] {
  const classes = line.match(/[A-Za-z0-9_:/.[\]%-]+/g) ?? [];

  return classes.filter((word) => word.length > 1 && !word.includes('className'));
}

/**
 * Reads the colours that the theme of Tailwind knows.
 *
 * The colours of the site are the tokens of `design/tokens.ts`, and the
 * theme of Tailwind is the `@theme` of the stylesheets of the site. A colour
 * that the tokens have and the theme does not is a colour that no class of
 * Tailwind can carry.
 *
 * @param stylesheets The stylesheets of the site.
 * @returns The names of the colours that the theme knows.
 */
export function readThemeColours(stylesheets: SourceFile[]): string[] {
  const colours = new Set<string>();

  for (const stylesheet of stylesheets) {
    const blocks = readCssBlocks(stylesheet.source).filter((block) =>
      block.selector.startsWith('@theme')
    );

    for (const block of blocks) {
      for (const match of block.declarations.matchAll(/--color-([a-z0-9-]+)\s*:/g)) {
        colours.add(match[1]);
      }
    }
  }

  return [...colours];
}

/**
 * The classes of a line that make the focus of an element disappear.
 *
 * They are `focus:outline-none` and `focus-visible:outline-none` of
 * Tailwind, and the `outline: none` of a style.
 */
const FOCUS_REMOVALS = ['focus:outline-none', 'focus-visible:outline-none', 'outline-none'];

/**
 * A place of the source where the focus is removed.
 */
export interface FocusRemoval {
  /** The file where it is. */
  file: string;
  /** The line where it is. */
  line: number;
  /** The classes of the line. */
  classes: string[];
}

/**
 * Finds the places of the source where the focus is removed.
 *
 * @param files The files of the site.
 * @returns The places where the focus is removed.
 */
export function findFocusRemovals(files: SourceFile[]): FocusRemoval[] {
  const removals: FocusRemoval[] = [];

  for (const file of files) {
    const lines = file.source.split('\n');

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];

      if (!FOCUS_REMOVALS.some((removal) => line.includes(removal))) {
        continue;
      }

      removals.push({
        file: file.file,
        line: index + 1,
        classes: readClasses(line),
      });
    }
  }

  return removals;
}

/**
 * Whether the stylesheets of the site declare a focus that is seen.
 *
 * A focus that is seen is an outline of at least two pixels on the element
 * that has the focus.
 *
 * @param stylesheets The stylesheets of the site.
 * @returns The blocks that declare such a focus.
 */
export function findVisibleFocusRules(stylesheets: SourceFile[]): CssBlock[] {
  const rules: CssBlock[] = [];

  for (const stylesheet of stylesheets) {
    for (const block of readCssBlocks(stylesheet.source)) {
      if (!block.selector.includes(':focus-visible')) {
        continue;
      }

      const outline = block.declarations.match(/outline(?:-width)?\s*:\s*([^;]+)/);

      if (!outline) {
        continue;
      }

      const width = parseFloat(outline[1]);

      if (Number.isFinite(width) && width >= 2) {
        rules.push(block);
      }
    }
  }

  return rules;
}
