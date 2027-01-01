import assert from 'node:assert/strict';
import test from 'node:test';

import { readFiles, readSiteFiles } from '../../lib/accessibility/repo.mts';

/**
 * Tests for M22.07 — The names of the controls, the images and the headings.
 *
 * These tests read the source of the site and verify:
 * - no element that is not interactive carries a click handler (the div-with-click rule),
 * - every page has exactly one h1 and its headings descend without skipping a level,
 * - every aria-labelledby and aria-describedby points at an element that exists.
 */

/**
 * The files that render the top-level heading of each page of the site.
 *
 * Some route files delegate to a client component (for example, the home page
 * renders the hero, and the job-fit page renders the analyzer), so this list
 * names the files that actually contain the page heading.
 */
const PAGES: { file: string; source: string }[] = readFiles([
  'src/components/hero/Hero.tsx',
  'app/contact/page.tsx',
  'src/components/jobFit/JobFitAnalyzer.tsx',
  'app/projects/projects-client.tsx',
  'app/resume/ResumePageClient.tsx',
  'app/design-system/page-client.tsx',
]);

/**
 * The attributes that tie one element to another by id.
 */
const ARIA_TIE_REGEX = /aria-(?:labelledby|describedby)="([^"]*)"/g;

/**
 * The ids that a file declares.
 */
function declaredIds(source: string): string[] {
  const ids: string[] = [];
  for (const match of source.matchAll(/id="([^"]*)"/g)) {
    ids.push(match[1]);
  }
  return ids;
}

test('no element that is not interactive carries a click handler', () => {
  const failures: { file: string; line: number }[] = [];

  for (const { file, source } of readSiteFiles(['.tsx', '.ts'])) {
    const lines = source.split('\n');

    for (let index = 0; index < lines.length; index += 1) {
      const line = lines[index];

      // A non-interactive element that carries an onClick is a div, a span,
      // a section, an article or a list item with a click handler.
      if (
        /<(div|span|section|article|li)\b/.test(line) &&
        /\bonClick\s*=/.test(line)
      ) {
        failures.push({ file, line: index + 1 });
      }
    }
  }

  assert.deepEqual(failures, []);
});

test('every page has exactly one h1', () => {
  for (const { file, source } of PAGES) {
    const h1Count = (source.match(/<h1\b[^>]*>/g) || []).length;
    assert.equal(
      h1Count,
      1,
      `${file} has ${h1Count} h1 headings, but every page has exactly one h1`
    );
  }
});

test('the headings of every page descend without skipping a level', () => {
  for (const { file, source } of PAGES) {
    const lines = source.split('\n');
    let previousLevel: number | undefined = undefined;

    for (const line of lines) {
      const match = line.match(/<h([1-6])\b/);
      if (!match) {
        continue;
      }

      const level = Number(match[1]);

      if (previousLevel !== undefined && level > previousLevel + 1) {
        assert.fail(
          `${file}: a heading of level h${level} follows a heading of level h${previousLevel}, so the headings skip a level`
        );
      }

      previousLevel = level;
    }
  }
});

test('every aria-labelledby and aria-describedby points at an element that exists', () => {
  for (const { file, source } of readSiteFiles(['.tsx', '.ts'])) {
    const ids = new Set(declaredIds(source));

    for (const match of source.matchAll(ARIA_TIE_REGEX)) {
      const targets = match[1].split(/\s+/);

      for (const target of targets) {
        assert.ok(
          ids.has(target),
          `${file}: aria-labelledby or aria-describedby points at #${target}, but no element declares that id`
        );
      }
    }
  }
});
