import { withSentryConfig } from '@sentry/nextjs/config';
import type { NextConfig } from 'next';

import { CACHE_HEADERS } from './src/lib/performance/cacheHeaders';

/** The security headers of the site, applied to every response. */
export const SECURITY_HEADERS: { key: string; value: string }[] = [
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'geolocation=(), microphone=(), camera=(), payment=()' },
];

/** The content security policy of the site.
 *
 * The policy allows scripts only from the site itself and from the Sentry CDN,
 * styles only from the site itself and from the Google Fonts stylesheet,
 * images only from the site itself and from data URIs (inline SVGs used as
 * decorations), and frames from nowhere.
 */
export const CONTENT_SECURITY_POLICY =
  "default-src 'self'; " +
  "script-src 'self' https://*.sentry.io; " +
  "style-src 'self' https://fonts.googleapis.com; " +
  "img-src 'self' data:; " +
  "font-src 'self' https://fonts.gstatic.com; " +
  "frame-ancestors 'none'";

const nextConfig: NextConfig = {
  /**
   * The headers of the site.
   *
   * The cache of the pages and of the assets is in
   * `src/lib/performance/cacheHeaders.ts`. The security headers are declared
   * here, next to the configuration of the site.
   */
  async headers() {
    return [
      ...CACHE_HEADERS,
      {
        source: '/(.*)',
        headers: [
          ...SECURITY_HEADERS,
          { key: 'Content-Security-Policy', value: CONTENT_SECURITY_POLICY },
        ],
      },
    ];
  },
};

export default withSentryConfig(nextConfig, {
  // The organization and the project the source maps belong to. They are set
  // when the Sentry project is created, which is the task M20.08.
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  // The key of the project. It is never written into a tracked file.
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // The build does not send anything to Sentry about itself. The statistics
  // of the build are not needed here, and the site keeps its data to itself.
  telemetry: false,
  // The source maps of the browser are kept.
  //
  // The SDK deletes them once they are uploaded, and the upload only happens
  // when there is a key. Without this the maps would be deleted by a build
  // that never uploaded them, and a failure in the production could not be
  // read.
  sourcemaps: {
    deleteSourcemapsAfterUpload: false,
  },
  // Next.js 15 and later keep the source maps of the browser in a place the
  // upload does not find on its own.
  widenClientFileUpload: true,
});
