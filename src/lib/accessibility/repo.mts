/**
 * The reading of the repository, for the rules that read the source.
 *
 * The rules of the accessibility are pure: they take the files of the site
 * and they never touch the filesystem, so that a test can give them what they
 * need. The walking of the repository is here, so that the three rules that
 * read the source of the site read it the same way.
 */

import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import type { SourceFile } from './source.ts';

/**
 * The root of the repository.
 */
export const REPO_ROOT = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..',
  '..',
  '..'
);

/**
 * The folders of the site that are read by the rules.
 */
export const SOURCE_DIRS = ['app', 'src'];

/**
 * The folders of the site that the rules do not read.
 *
 * The rules read the words of the site, and the words of the rules are the
 * words of the site too: the folder of the rules is left out, the same way
 * the folder of the rules of the performance is left out.
 */
export const SKIPPED_DIRS = ['src/lib/accessibility', 'src/lib/performance'];

/**
 * Lists the files of a folder, and of the folders under it.
 *
 * @param directory The folder to walk.
 * @returns The paths of the files.
 */
export function listFiles(directory: string): string[] {
  const files: string[] = [];

  for (const entry of readdirSync(directory)) {
    const full = path.join(directory, entry);

    if (statSync(full).isDirectory()) {
      files.push(...listFiles(full));
      continue;
    }

    files.push(full);
  }

  return files;
}

/**
 * Reads the files of the site that the rules read.
 *
 * @param extensions The endings of the files that are read.
 * @returns The files and their source.
 */
export function readSiteFiles(extensions: string[]): SourceFile[] {
  const files: SourceFile[] = [];

  for (const directory of SOURCE_DIRS) {
    for (const file of listFiles(path.join(REPO_ROOT, directory))) {
      if (!extensions.some((extension) => file.endsWith(extension))) {
        continue;
      }

      const relative = path.relative(REPO_ROOT, file).split(path.sep).join('/');

      if (SKIPPED_DIRS.some((skipped) => relative.startsWith(skipped))) {
        continue;
      }

      if (/\.(test|spec)\./.test(relative)) {
        continue;
      }

      files.push({ file: relative, source: readFileSync(file, 'utf8') });
    }
  }

  return files;
}

/**
 * Reads the files of the site that are named one by one.
 *
 * @param relativePaths The paths of the files, relative to the root.
 * @returns The files and their source.
 */
export function readFiles(relativePaths: string[]): SourceFile[] {
  return relativePaths.map((file) => ({
    file,
    source: readFileSync(path.join(REPO_ROOT, file), 'utf8'),
  }));
}
