import assert from 'node:assert/strict';
import test from 'node:test';

import { readFiles, readSiteFiles } from '../../lib/accessibility/repo.mts';

/**
 * The source of the environment module, which declares which variables are
 * public (exposed to the browser) and which are server-only secrets.
 */
const ENV_FILES = readFiles(['src/lib/env.ts']);
const ENV_SOURCE = ENV_FILES[0].source;

/**
 * The secret variable names that must never appear in client-side code.
 */
const SECRET_NAMES = [
  'GEMINI_API_KEY',
  'GEMINI_MODEL',
  'GEMINI_EMBEDDING_MODEL',
  'SUPABASE_URL',
  'SUPABASE_ANON_KEY',
  'SUPABASE_SERVICE_ROLE_KEY',
  'GITHUB_TOKEN',
  'SENTRY_DSN',
  'POSTHOG_KEY',
  'POSTHOG_HOST',
  'UPSTASH_REDIS_REST_URL',
  'UPSTASH_REDIS_REST_TOKEN',
];

/**
 * All client components of the site.
 */
const CLIENT_FILES = readSiteFiles(['.tsx', '.ts']).filter((file) =>
  file.source.includes("'use client'")
);

/**
 * The prefix of a process.env read of a secret variable.
 */
const SECRET_READ_PATTERNS = SECRET_NAMES.map(
  (name) => `process.env.${name}`
);

/**
 * The public schema of the environment module, extracted from its source.
 */
const PUBLIC_SCHEMA = (() => {
  const start = ENV_SOURCE.indexOf('const publicEnvSchema = z.object({');
  assert.ok(start !== -1, 'publicEnvSchema declaration found');
  const end = ENV_SOURCE.indexOf('});', start);
  assert.ok(end !== -1, 'end of publicEnvSchema found');
  return ENV_SOURCE.slice(start, end);
})();

test('the public schema of the environment contains no secret variables', () => {
  assert.ok(
    PUBLIC_SCHEMA.includes('NEXT_PUBLIC_SITE_URL'),
    'public schema declares NEXT_PUBLIC_SITE_URL'
  );
  assert.ok(
    PUBLIC_SCHEMA.includes('NEXT_PUBLIC_SENTRY_DSN'),
    'public schema declares NEXT_PUBLIC_SENTRY_DSN'
  );

  for (const secret of SECRET_NAMES) {
    // Match the secret name as a standalone property key (preceded by start
    // of line or whitespace, followed by a colon), so that we don't match
    // NEXT_PUBLIC_SENTRY_DSN when checking for SENTRY_DSN.
    const secretPattern = new RegExp(`(?:^|\\s)${secret}:`);
    assert.ok(
      !secretPattern.test(PUBLIC_SCHEMA),
      `public schema does not declare ${secret}`
    );
  }
});

test('no client component contains a secret variable name', () => {
  for (const file of CLIENT_FILES) {
    for (const secret of SECRET_NAMES) {
      assert.ok(
        !file.source.includes(secret),
        `${file.file} does not contain ${secret}`
      );
    }

    for (const pattern of SECRET_READ_PATTERNS) {
      assert.ok(
        !file.source.includes(pattern),
        `${file.file} does not read ${pattern}`
      );
    }
  }
});
