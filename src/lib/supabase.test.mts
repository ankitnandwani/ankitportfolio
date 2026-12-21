import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

/**
 * `src/lib/supabase.ts` is loaded by the routes of the API, and the build of
 * the site loads them. The library of Supabase refuses an address that
 * cannot be reached, so the client is made when it is asked for and not when
 * the module is loaded. That is the property this file holds, and it is the
 * property the build of the pipeline of M21.08 needs.
 *
 * The module is only evaluated once, so the check is done in a child process,
 * which starts with a clean environment every time.
 */

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * The variables the server side schema of `src/lib/env.ts` requires.
 *
 * This list has to match that schema, the same way the list of
 * `src/lib/env.test.mts` does.
 */
const REQUIRED_ENV_VARS: Record<string, string> = {
  NEXT_PUBLIC_SITE_URL: 'https://example.com',
  GEMINI_API_KEY: 'test-key',
  GEMINI_MODEL: 'test-model',
  GEMINI_EMBEDDING_MODEL: 'test-embedding-model',
  SUPABASE_URL: 'https://example.supabase.co',
  SUPABASE_ANON_KEY: 'test-anon-key',
  SUPABASE_SERVICE_ROLE_KEY: 'test-service-role-key',
  GITHUB_TOKEN: 'test-github-token',
};

/**
 * The script the child process runs. It loads the module of the client and
 * writes what it found.
 */
const LOAD_SUPABASE_SCRIPT =
  "const m = await import('./src/lib/supabase.ts');" +
  'console.log(JSON.stringify({ anon: typeof m.getSupabaseAnonClient, role: typeof m.getSupabaseServiceRoleClient }));';

/**
 * Loads the module of the client in a child process.
 *
 * @param overrides The variables to set, or to remove when the value is null.
 * @returns The standard output of the child process.
 */
function loadSupabase(overrides: Record<string, string | null> = {}): string {
  const env: NodeJS.ProcessEnv = { ...process.env, ...REQUIRED_ENV_VARS };

  for (const [name, value] of Object.entries(overrides)) {
    if (value === null) {
      delete env[name];
    } else {
      env[name] = value;
    }
  }

  return execFileSync(
    process.execPath,
    [
      '--disable-warning=MODULE_TYPELESS_PACKAGE_JSON',
      '--input-type=module',
      '-e',
      LOAD_SUPABASE_SCRIPT,
    ],
    { cwd: REPO_ROOT, env, encoding: 'utf8' }
  );
}

test('the module of the client loads without a project that can be reached', () => {
  const output = loadSupabase({ SUPABASE_URL: 'your_supabase_url' });

  const parsed = JSON.parse(output.trim().split('\n').pop() ?? '{}');
  assert.equal(parsed.anon, 'function');
  assert.equal(parsed.role, 'function');
});

test('the module of the client loads with the placeholders of the example file', () => {
  const output = loadSupabase({
    SUPABASE_URL: 'your_supabase_url',
    SUPABASE_ANON_KEY: 'your_supabase_anon_key',
    SUPABASE_SERVICE_ROLE_KEY: 'your_supabase_service_role_key',
  });

  const parsed = JSON.parse(output.trim().split('\n').pop() ?? '{}');
  assert.equal(parsed.anon, 'function');
  assert.equal(parsed.role, 'function');
});
