import assert from 'node:assert/strict';
import test from 'node:test';

import { readFiles } from '../../lib/accessibility/repo.mts';

/** The configuration file of the site. */
const CONFIG = readFiles(['next.config.ts']);

/** The source of next.config.ts. */
const SOURCE = CONFIG[0].source;

test('every response carries the security headers', () => {
  assert.ok(SOURCE.includes("key: 'X-Content-Type-Options'"), 'the header X-Content-Type-Options is declared');
  assert.ok(sourceIncludesValue(SOURCE, 'nosniff'), 'the header X-Content-Type-Options has the value nosniff');
  assert.ok(SOURCE.includes("key: 'X-Frame-Options'"), 'the header X-Frame-Options is declared');
  assert.ok(SOURCE.includes("value: 'DENY'"), 'the header X-Frame-Options has the value DENY');
  assert.ok(SOURCE.includes("key: 'Referrer-Policy'"), 'the header Referrer-Policy is declared');
  assert.ok(
    SOURCE.includes("value: 'strict-origin-when-cross-origin'"),
    'the header Referrer-Policy has the value strict-origin-when-cross-origin'
  );
  assert.ok(SOURCE.includes("key: 'Permissions-Policy'"), 'the header Permissions-Policy is declared');
  assert.ok(
    sourceIncludesValue(SOURCE, 'geolocation=(), microphone=(), camera=(), payment=()'),
    'the header Permissions-Policy restricts device features'
  );
});

test('every response carries the content security policy', () => {
  assert.ok(SOURCE.includes("key: 'Content-Security-Policy'"), 'the header Content-Security-Policy is declared');

  assert.ok(SOURCE.includes("default-src 'self'"), 'the CSP allows resources only from the site itself');
  assert.ok(SOURCE.includes("script-src 'self'"), 'the CSP allows scripts only from the site itself');
  assert.ok(
    !SOURCE.includes("'unsafe-inline'") && !SOURCE.includes("'unsafe-eval'"),
    'the CSP does not allow unsafe-inline or unsafe-eval for scripts'
  );
  assert.ok(SOURCE.includes("style-src 'self' https://fonts.googleapis.com"), 'the CSP allows styles only from the site itself and from Google Fonts');
  assert.ok(SOURCE.includes("frame-ancestors 'none'"), 'the CSP does not allow framing');
});

function sourceIncludesValue(source: string, value: string): boolean {
  return source.includes(`value: '${value}'`);
}
