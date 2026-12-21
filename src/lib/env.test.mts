import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

/**
 * `src/lib/env.ts` validates the environment when the module is evaluated and
 * throws when a variable is missing. A test cannot import it twice with two
 * different environments, because the module is only evaluated once. The
 * validation is therefore checked in a child process, which starts with a
 * clean environment every time.
 */

const REPO_ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/**
 * The variables the server side schema of `src/lib/env.ts` requires.
 *
 * This list has to match that schema. A variable that becomes required has to
 * be added here, and a variable that stops being required has to be taken
 * out, so the test fails loudly when the two disagree.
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
 * Builds the environment of the child process.
 *
 * @param overrides The variables to set, or to remove when the value is null.
 */
function buildEnv(overrides: Record<string, string | null> = {}): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = { ...process.env, ...REQUIRED_ENV_VARS };

  // The analytics credentials are optional, so they are removed unless the
  // test asks for them.
  delete env.POSTHOG_KEY;
  delete env.POSTHOG_HOST;

  // The monitoring credentials are optional as well, and so are the two
  // variables of the rate limit store that no milestone has reached.
  delete env.SENTRY_DSN;
  delete env.NEXT_PUBLIC_SENTRY_DSN;
  delete env.UPSTASH_REDIS_REST_URL;
  delete env.UPSTASH_REDIS_REST_TOKEN;

  // The email configuration is optional as well, and the tests that care
  // about it set the variables they need themselves.
  delete env.EMAIL_PROVIDER;
  delete env.EMAIL_API_KEY;
  delete env.EMAIL_TO;
  delete env.EMAIL_FROM;
  delete env.EMAIL_REPLY_TO;

  for (const [name, value] of Object.entries(overrides)) {
    if (value === null) {
      delete env[name];
    } else {
      env[name] = value;
    }
  }

  return env;
}

/**
 * The script the child process runs. It loads the environment module and
 * writes what it found.
 */
const LOAD_ENV_SCRIPT =
  "const m = await import('./src/lib/env.ts');" +
  "console.log(JSON.stringify({ key: m.env.POSTHOG_KEY ?? null, host: m.env.POSTHOG_HOST ?? null, dsn: m.env.SENTRY_DSN ?? null, replyTo: m.env.EMAIL_REPLY_TO ?? null, window: m.env.RATE_LIMIT_WINDOW_SECONDS ?? null }));";

/**
 * Reads the example file of the environment.
 *
 * The pipeline of M21.08 copies this file over `.env.local` before it builds,
 * because the pipeline has no secrets and the build needs the variables to be
 * there. The file therefore has to be an environment that the module accepts,
 * and this function is what lets a test say so.
 *
 * @returns The variables of the example file, as they are written in it.
 */
function readExampleEnv(): Record<string, string> {
  const contents = readFileSync(path.join(REPO_ROOT, '.env.example'), 'utf8');
  const example: Record<string, string> = {};

  for (const line of contents.split('\n')) {
    const trimmed = line.trim();

    if (trimmed === '' || trimmed.startsWith('#')) {
      continue;
    }

    const separator = trimmed.indexOf('=');

    if (separator === -1) {
      continue;
    }

    example[trimmed.slice(0, separator).trim()] = trimmed.slice(separator + 1).trim();
  }

  return example;
}

/**
 * Loads the environment module in a child process.
 *
 * @param env The environment of the child process.
 * @returns The standard output of the child process.
 */
function loadEnv(env: NodeJS.ProcessEnv): string {
  return execFileSync(
    process.execPath,
    ['--disable-warning=MODULE_TYPELESS_PACKAGE_JSON', '--input-type=module', '-e', LOAD_ENV_SCRIPT],
    { cwd: REPO_ROOT, env, encoding: 'utf8' }
  );
}

test('the environment loads without the analytics credentials', () => {
  const output = loadEnv(buildEnv());

  const parsed = JSON.parse(output.trim().split('\n').pop() ?? '{}');
  assert.equal(parsed.key, null);
  assert.equal(parsed.host, null);
});

test('the environment loads with the analytics credentials', () => {
  const output = loadEnv(
    buildEnv({
      POSTHOG_KEY: 'phc_abc123DEF456',
      POSTHOG_HOST: 'https://eu.i.posthog.com',
    })
  );

  const parsed = JSON.parse(output.trim().split('\n').pop() ?? '{}');
  assert.equal(parsed.key, 'phc_abc123DEF456');
  assert.equal(parsed.host, 'https://eu.i.posthog.com');
});

test('the environment loads without the monitoring credentials', () => {
  const output = loadEnv(buildEnv());

  const parsed = JSON.parse(output.trim().split('\n').pop() ?? '{}');
  assert.equal(parsed.dsn, null);
});

test('the environment loads with the monitoring credentials', () => {
  const output = loadEnv(
    buildEnv({
      SENTRY_DSN: 'https://example@sentry.example.com/1',
    })
  );

  const parsed = JSON.parse(output.trim().split('\n').pop() ?? '{}');
  assert.equal(parsed.dsn, 'https://example@sentry.example.com/1');
});

test('the environment still refuses to load without a required variable', () => {
  const env = buildEnv();
  delete env.GEMINI_API_KEY;

  let message = '';
  try {
    loadEnv(env);
    assert.fail('the environment module should have refused to load');
  } catch (error) {
    const failure = error as { stderr?: string; message?: string };
    message = `${failure.stderr ?? ''}${failure.message ?? ''}`;
  }

  assert.match(message, /GEMINI_API_KEY/);
});

test('the environment does not name the analytics credentials when they are missing', () => {
  let message = '';
  try {
    loadEnv(buildEnv());
    assert.fail('the environment module should have refused to load');
  } catch (error) {
    const failure = error as { stderr?: string; message?: string };
    message = `${failure.stderr ?? ''}${failure.message ?? ''}`;
  }

  assert.equal(message.includes('POSTHOG_KEY'), false);
  assert.equal(message.includes('POSTHOG_HOST'), false);
});

test('the environment loads when an optional variable is empty', () => {
  const output = loadEnv(
    buildEnv({
      POSTHOG_KEY: '',
      EMAIL_REPLY_TO: '',
    })
  );

  const parsed = JSON.parse(output.trim().split('\n').pop() ?? '{}');
  assert.equal(parsed.key, null);
  assert.equal(parsed.replyTo, null);
});

test('the environment loads when an optional number is empty', () => {
  const output = loadEnv(buildEnv({ RATE_LIMIT_WINDOW_SECONDS: '' }));

  const parsed = JSON.parse(output.trim().split('\n').pop() ?? '{}');
  assert.equal(parsed.window, null);
});

test('the environment still refuses to load when a required variable is empty', () => {
  let message = '';
  try {
    loadEnv(buildEnv({ GEMINI_API_KEY: '' }));
    assert.fail('the environment module should have refused to load');
  } catch (error) {
    const failure = error as { stderr?: string; message?: string };
    message = `${failure.stderr ?? ''}${failure.message ?? ''}`;
  }

  assert.match(message, /GEMINI_API_KEY/);
});

test('the environment of the pipeline, which is the example file, loads', () => {
  const output = loadEnv(buildEnv(readExampleEnv()));

  const parsed = JSON.parse(output.trim().split('\n').pop() ?? '{}');
  // The example file leaves the address of the reply empty, and an empty
  // value is a value that has not been filled in.
  assert.equal(parsed.replyTo, null);
});
