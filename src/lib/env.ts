import { z } from "zod";

/**
 * An optional number of milliseconds.
 *
 * A value that is not a number is ignored, the same way the limits of the
 * chat ignore one, so a wrong value in the environment does not stop the
 * site from booting: the default of the code is used instead.
 */
const optionalMilliseconds = z.preprocess((value) => {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  const parsed = Number(value);

  return Number.isFinite(parsed) && parsed > 0 ? parsed : undefined;
}, z.number().int().positive().optional());

/**
 * The value of a variable that has not been filled in.
 *
 * A variable that is missing and a variable that is empty are the same thing.
 * This is the convention of dotenv, and it is the rule of the repository: a
 * setting that has not been filled in never makes the code fail. It is also
 * what lets the placeholders of `.env.example` be copied over `.env.local` for
 * a build that does not need the secrets, such as the build of the pipeline.
 *
 * @param value The value that was read from the environment.
 * @returns The value, or undefined when it was not filled in.
 */
function emptyToUndefined(value: unknown): unknown {
  return value === undefined || value === null || value === '' ? undefined : value;
}

/**
 * An optional string of the environment.
 */
const optionalText = z.preprocess(emptyToUndefined, z.string().nonempty().optional());

/**
 * An optional address of the email, with the same rule as `optionalText`.
 */
const optionalEmail = z.preprocess(emptyToUndefined, z.string().email().optional());

/**
 * An optional number of the environment, with the same rule as `optionalText`.
 */
const optionalNumber = z.preprocess(
  emptyToUndefined,
  z.coerce.number().int().positive().optional()
);

/**
 * An optional provider of the email, with the same rule as `optionalText`.
 */
const optionalProvider = z.preprocess(emptyToUndefined, z.enum(['resend', 'console']).optional());

// Variables that must be present in every environment (server and browser).
// Every optional variable of the schema follows the rule of
// `emptyToUndefined`: a value that has not been filled in is the same as a
// value that is not there.
const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().nonempty(),
  // The DSN of the browser side of the monitoring. It is optional, because
  // the site runs without a monitoring project. A DSN of Sentry is not a
  // secret: it is written in the page by design and only allows sending
  // events to the project it belongs to. The key of the project is not the
  // same thing and never leaves the server.
  NEXT_PUBLIC_SENTRY_DSN: optionalText,
});

// Server-only secrets. These are never exposed to the browser, so they are
// only validated when running on the server.
const serverEnvSchema = publicEnvSchema.extend({
  GEMINI_API_KEY: z.string().nonempty(),
  GEMINI_MODEL: z.string().nonempty(),
  GEMINI_EMBEDDING_MODEL: z.string().nonempty(),
  SUPABASE_URL: z.string().nonempty(),
  SUPABASE_ANON_KEY: z.string().nonempty(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().nonempty(),
  GITHUB_TOKEN: z.string().nonempty(),
  // The analytics credentials are optional. Without them the analytics layer
  // stays in its console only mode, which is how the site runs until a
  // PostHog project is set up. The same is true of the variables that are
  // only used by a milestone that has not been reached yet.
  POSTHOG_KEY: optionalText,
  POSTHOG_HOST: optionalText,
  // The monitoring credentials are optional. Without them the monitoring
  // stays off, which is how the site runs until a Sentry project is set up.
  // The Upstash variables are optional as well: no milestone has reached the
  // rate limit store that would use them, and a variable that nothing reads
  // must not stop the site from booting.
  SENTRY_DSN: optionalText,
  UPSTASH_REDIS_REST_URL: optionalText,
  UPSTASH_REDIS_REST_TOKEN: optionalText,
  // The limits of the chat. They are optional, because the code has the
  // values PRD §48 suggests and a missing variable only means the default
  // is used.
  RATE_LIMIT_WINDOW_SECONDS: optionalNumber,
  RATE_LIMIT_MAX_REQUESTS: optionalNumber,
  RATE_LIMIT_DAILY_MAX: optionalNumber,
  // The limits of the job fit analyzer. They are optional, because the
  // code has the defaults and a missing variable only means the default
  // is used.
  JOB_FIT_WINDOW_SECONDS: optionalNumber,
  JOB_FIT_MAX_REQUESTS: optionalNumber,
  JOB_FIT_DAILY_WINDOW_SECONDS: optionalNumber,
  JOB_FIT_DAILY_MAX_REQUESTS: optionalNumber,
  JOB_FIT_MAX_TOKENS: optionalNumber,
  // The limits of the contact form. They are optional, because the
  // code has the defaults and a missing variable only means the default
  // is used.
  CONTACT_FORM_WINDOW_SECONDS: optionalNumber,
  CONTACT_FORM_MAX_REQUESTS: optionalNumber,
  CONTACT_FORM_DAILY_WINDOW_SECONDS: optionalNumber,
  CONTACT_FORM_DAILY_MAX_REQUESTS: optionalNumber,
  // Email delivery configuration
  EMAIL_PROVIDER: optionalProvider,
  EMAIL_API_KEY: optionalText,
  EMAIL_TO: optionalEmail,
  EMAIL_FROM: optionalText,
  EMAIL_REPLY_TO: optionalEmail,
  // The thresholds of the monitoring of the performance. They are optional
  // and they are the time an operation may take before it is reported. A
  // missing one means the default of the code is used, which is written next
  // to the code that measures the operation.
  PERFORMANCE_CHAT_THRESHOLD_MS: optionalMilliseconds,
  PERFORMANCE_JOB_FIT_THRESHOLD_MS: optionalMilliseconds,
  PERFORMANCE_CONTACT_THRESHOLD_MS: optionalMilliseconds,
  PERFORMANCE_GITHUB_FETCH_THRESHOLD_MS: optionalMilliseconds,
  PERFORMANCE_RETRIEVAL_THRESHOLD_MS: optionalMilliseconds,
  PERFORMANCE_GENERATION_THRESHOLD_MS: optionalMilliseconds,
});

export type Env = z.infer<typeof serverEnvSchema>;

const isServer = typeof window === "undefined";

// On the client only public variables exist, so validate just those.
const parsed = isServer
  ? serverEnvSchema.safeParse(process.env)
  : publicEnvSchema.safeParse({
      NEXT_PUBLIC_SITE_URL: process.env.NEXT_PUBLIC_SITE_URL,
    });

if (!parsed.success) {
  const missing = parsed.error.issues
    .map((issue) => issue.path.join("."))
    .join(", ");
  throw new Error(`Missing or invalid environment variable(s): ${missing}`);
}

// Server-side secrets are typed as available because client code paths that
// read them are only ever executed on the server. On the client they are
// undefined, so never rely on them from a client component.
export const env = parsed.data as Env;
