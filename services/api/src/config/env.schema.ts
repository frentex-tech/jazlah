import { createPrivateKey, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { integerEnvVar } from './integer-env-var';
import { CORS_WILDCARD, isCorsOrigin } from './is-cors-origin';
import { ISOLATION_LEVELS } from './isolation-levels.constants';
import { isPostgresUrl } from './is-postgres-url';
import { isBucketName } from './is-bucket-name';
import { isHttpBaseUrl } from './is-http-base-url';
import { isRedisUrl } from './is-redis-url';
import { LOG_LEVELS } from './log-levels.constants';
import { DEPLOYMENT_ENVS } from './deployment-envs.constants';
import { NODE_ENVS } from './node-envs.constants';
import { STORAGE_PROVIDERS } from './storage-providers.constants';
import { DELIVERY_PROVIDERS } from './delivery-providers.constants';
import { SMS_PROVIDERS } from './sms-providers.constants';
import { SMS_PROVIDER_VARIABLES } from './sms-provider-variables.constants';
import { AUTH_OTP_DELIVERIES } from './auth-otp-deliveries.constants';
import { findMissingProviderVariables } from './find-missing-provider-variables';
import { parseReviewAccounts } from './parse-review-accounts';

const DATABASE_URL_EXPECTED =
  'expected a PostgreSQL connection URL (postgresql://user:password@host:port/database)';
const REDIS_URL_EXPECTED =
  'expected a Redis connection URL (redis://[:password@]host:port[/database], or rediss:// for TLS; scheme in lowercase, database 0 to 15)';
const REDIS_KEY_PREFIX_EXPECTED =
  'expected lowercase letters and digits in words joined by single hyphens (jazla)';
const CORS_ORIGINS_EXPECTED =
  'expected a comma-separated list of origins such as https://app.example.com (scheme, host and optional port; no path or trailing slash), or *';
const TRUST_PROXY_HOPS_IN_PRODUCTION =
  'required when NODE_ENV is production: the number of proxies (load balancers) in front of the API, usually 1';
const QUEUE_WORKERS_IN_PRODUCTION =
  'required when NODE_ENV is production: true for a worker process, false for an API process';
const CORS_WILDCARD_IN_PRODUCTION =
  'a wildcard (*) is not allowed when NODE_ENV is production: list each allowed origin';
const HTTP_BASE_URL_EXPECTED =
  'expected an http:// or https:// URL with no query, fragment, credentials or trailing slash';
const STORAGE_REGION_EXPECTED =
  'expected a region name of lowercase letters, digits and hyphens (us-east-1)';
const BUCKET_NAME_EXPECTED =
  'expected a bucket name: 3 to 63 lowercase letters, digits, dots and hyphens, starting and ending with a letter or digit';
const PRIVATE_BUCKET_SEPARATE =
  'must differ from STORAGE_PUBLIC_BUCKET: public and private objects are kept in separate buckets';
const SMS_PROVIDERS_EXPECTED = `expected a comma-separated list of: ${SMS_PROVIDERS.join(', ')}`;
const SMS_PROVIDERS_REPEATED = 'a provider is listed more than once';
const SMS_LOG_FALLBACK_IN_PRODUCTION =
  'log returns OTP codes to the app: in production it may only be listed alone, never as a fallback behind a real provider';
const STORAGE_DISABLED_IN_PRODUCTION =
  'disabled turns uploads off: not allowed when DEPLOYMENT_ENV is production';
const DEPLOYMENT_ENV_IN_PRODUCTION =
  'required when NODE_ENV is production: staging or production';
const DEPLOYMENT_ENV_OUTSIDE_PRODUCTION =
  'only development is allowed when NODE_ENV is not production';
const PENDING_TTL_AFTER_UPLOAD_EXPIRY =
  'must be greater than STORAGE_UPLOAD_URL_EXPIRY_SECONDS, so an upload is never removed while its upload URL is still valid';

const AUTH_SECRET_EXPECTED =
  'expected a secret of at least 32 characters (for example the output of: openssl rand -base64 48)';
const AUTH_SECRET_IN_PRODUCTION = `required when NODE_ENV is production: ${AUTH_SECRET_EXPECTED}`;
const AUTH_SECRETS_DIFFER =
  'must differ from AUTH_ACCESS_TOKEN_SECRET: one secret signs tokens, the other hashes verification codes';
const AUTH_KEY_ID_EXPECTED =
  'expected a key id of 1 to 32 letters, digits, dashes or underscores';
const AUTH_PREVIOUS_KEY_TOGETHER =
  'AUTH_ACCESS_TOKEN_PREVIOUS_SECRET and AUTH_ACCESS_TOKEN_PREVIOUS_KEY_ID are set together or not at all';
const AUTH_PREVIOUS_KEY_ID_DIFFERS =
  'must differ from AUTH_ACCESS_TOKEN_KEY_ID: a rotation gives the new key a new id';
const VENDORS_IBAN_KEY_EXPECTED =
  'expected 32 random bytes in base64 (for example the output of: openssl rand -base64 32)';
const VENDORS_IBAN_KEY_IN_PRODUCTION = `required when NODE_ENV is production: ${VENDORS_IBAN_KEY_EXPECTED}`;
const AUTH_REVIEW_ACCOUNTS_EXPECTED =
  'expected a comma-separated list of phone:code pairs (a Saudi mobile number and a code of digits), each phone once';
const AUTH_REVIEW_CODE_LENGTH =
  'every review code must have AUTH_OTP_LENGTH digits';
const AUTH_OTP_DELIVERY_EXPECTED = `expected one of ${AUTH_OTP_DELIVERIES.join(', ')}`;
const TWILIO_VERIFY_LENGTH =
  'must be 6 when AUTH_OTP_DELIVERY is twilio_verify';

/** An optional secret: unset or empty is undefined; otherwise at least 32 characters. */
function optionalSecret() {
  return z.preprocess(
    (value) => (value === '' ? undefined : value),
    z.string().min(32, { error: AUTH_SECRET_EXPECTED }).optional(),
  );
}

/** Whether a value is exactly 32 bytes written in standard base64: an AES-256 key. */
function isAes256KeyBase64(value: string): boolean {
  return (
    /^[A-Za-z0-9+/]{43}=$/.test(value) &&
    Buffer.from(value, 'base64').length === 32
  );
}

/** A signing key id, as it appears in a token header (`kid`). */
function keyId() {
  return z
    .string()
    .regex(/^[A-Za-z0-9_-]{1,32}$/, { error: AUTH_KEY_ID_EXPECTED });
}

const FIREBASE_KEY_EXPECTED =
  'expected base64-encoded Firebase service-account JSON with an RSA private key';

const serviceAccountSchema = z.object({
  type: z.literal('service_account'),
  project_id: z.string().trim().min(1),
  client_email: z.email(),
  private_key: z.string().min(1),
});

/**
 * Every environment variable the API reads, validated at startup.
 * Add a variable here only when code uses it, and list it in `.env.example`.
 * Each message says what was expected and never repeats the value.
 */
export const envSchema = z
  .object({
    NODE_ENV: z
      .enum(NODE_ENVS, { error: `expected one of ${NODE_ENVS.join(', ')}` })
      .default('development'),
    // Where this process is deployed: development, staging or production. Separate from
    // NODE_ENV, which stays production on staging so the build runs as in production.
    // Required when NODE_ENV is production (staging or production, no default, so a
    // forgotten value never starts as either); elsewhere only development, the default.
    DEPLOYMENT_ENV: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .enum(DEPLOYMENT_ENVS, {
          error: `expected one of ${DEPLOYMENT_ENVS.join(', ')}`,
        })
        .optional(),
    ),
    WELCOME_PUSH: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.enum(['on', 'off']).default('off'),
    ),
    PUSH_PROVIDER: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.enum(['log', 'fcm']).default('log'),
    ),
    FIREBASE_SERVICE_ACCOUNT_JSON: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string({ error: FIREBASE_KEY_EXPECTED })
        .optional()
        .transform((value, context) => {
          if (value === undefined) return undefined;
          try {
            const bytes = Buffer.from(value, 'base64');
            if (bytes.toString('base64') === value) {
              const account = serviceAccountSchema.parse(
                JSON.parse(bytes.toString('utf8')),
              );
              if (
                createPrivateKey(account.private_key).asymmetricKeyType ===
                'rsa'
              ) {
                return {
                  projectId: account.project_id,
                  clientEmail: account.client_email,
                  privateKey: account.private_key,
                };
              }
            }
          } catch {
            // Parsing errors may contain parts of the credential.
          }
          context.addIssue({ code: 'custom', message: FIREBASE_KEY_EXPECTED });
          return z.NEVER;
        }),
    ),
    PORT: z.coerce
      .number({ error: 'expected an integer from 1 to 65535' })
      .int({ error: 'expected an integer from 1 to 65535' })
      .min(1, { error: 'expected an integer from 1 to 65535' })
      .max(65535, { error: 'expected an integer from 1 to 65535' })
      .default(3000),
    // The whole shutdown, under a typical 30 s orchestrator grace period and above the
    // 25 s the job workers get to finish (QUEUE_SHUTDOWN_TIMEOUT_MS).
    SHUTDOWN_DEADLINE_MS: integerEnvVar(1_000, 29_000, 28_000),
    LOG_LEVEL: z
      .enum(LOG_LEVELS, { error: `expected one of ${LOG_LEVELS.join(', ')}` })
      .default('info'),
    // Required, no default: the URL holds the password, so it only comes from the environment.
    DATABASE_URL: z
      .string({ error: `required: ${DATABASE_URL_EXPECTED}` })
      .refine(isPostgresUrl, { error: DATABASE_URL_EXPECTED }),
    // The PostgreSQL connection pool and transaction defaults (.claude/rules/database.md).
    DATABASE_POOL_SIZE: integerEnvVar(1, 200, 10),
    DATABASE_CONNECTION_TIMEOUT_MS: integerEnvVar(100, 60_000, 5_000),
    DATABASE_TRANSACTION_TIMEOUT_MS: integerEnvVar(100, 60_000, 5_000),
    DATABASE_TRANSACTION_MAX_WAIT_MS: integerEnvVar(100, 60_000, 2_000),
    DATABASE_ISOLATION_LEVEL: z
      .enum(ISOLATION_LEVELS, {
        error: `expected one of ${ISOLATION_LEVELS.join(', ')}`,
      })
      .default('ReadCommitted'),
    // Required, no default: the URL can hold the password, so it only comes from the environment.
    REDIS_URL: z
      .string({ error: `required: ${REDIS_URL_EXPECTED}` })
      .refine(isRedisUrl, { error: REDIS_URL_EXPECTED }),
    // The first segment of every key the API writes to Redis: rate limit counters
    // (`<prefix>:rate-limit:...`) and BullMQ queues (`<prefix>:<queue>:...`). Each e2e run
    // sets its own, so runs never see each other's keys (scripts/e2e.mjs).
    REDIS_KEY_PREFIX: z
      .string()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, { error: REDIS_KEY_PREFIX_EXPECTED })
      .default('jazla'),
    // Serve the API documentation at /docs. Unset: on in development and test, off in
    // production. Only "true" or "false" are accepted.
    API_DOCS_ENABLED: z
      .enum(['true', 'false'], { error: 'expected true or false' })
      .optional()
      .transform((value) =>
        value === undefined ? undefined : value === 'true',
      ),
    // Browser origins allowed by CORS, comma-separated. Empty: CORS is off.
    CORS_ORIGINS: z
      .string()
      .default('')
      .transform((value) =>
        value
          .split(',')
          .map((origin) => origin.trim())
          .filter((origin) => origin !== ''),
      )
      .refine((origins) => origins.every(isCorsOrigin), {
        error: CORS_ORIGINS_EXPECTED,
      }),
    // How many reverse proxies (load balancers) in front of the API to trust for the
    // client address in X-Forwarded-For. 0: the address of the TCP peer is the client.
    // Required in production (no default there), 0 elsewhere when unset; an empty value
    // counts as unset.
    TRUST_PROXY_HOPS: z.preprocess(
      (value) => (value === '' ? undefined : value),
      integerEnvVar(0, 10).optional(),
    ),
    // Whether this process runs queue workers (processors and schedulers); producers
    // work either way. Required in production, where API and worker processes run
    // separately (DECISIONS.md, "Workers by role"); true elsewhere when unset. Only
    // "true" or "false"; an empty value counts as unset.
    QUEUE_WORKERS_ENABLED: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .enum(['true', 'false'], { error: 'expected true or false' })
        .optional()
        .transform((value) =>
          value === undefined ? undefined : value === 'true',
        ),
    ),
    // The largest JSON body accepted (the only type), in kilobytes. Files go to object storage directly.
    REQUEST_BODY_LIMIT_KB: integerEnvVar(1, 10_240, 100),
    // The default rate limit: at most RATE_LIMIT_MAX_REQUESTS requests per client
    // address in each window of RATE_LIMIT_WINDOW_MS milliseconds.
    RATE_LIMIT_WINDOW_MS: integerEnvVar(1_000, 3_600_000, 60_000),
    RATE_LIMIT_MAX_REQUESTS: integerEnvVar(1, 1_000_000, 300),
    // The pre-routing limit: at most this many requests of any kind (unknown routes and
    // malformed bodies included) per client address in each RATE_LIMIT_WINDOW_MS.
    RATE_LIMIT_PRE_ROUTING_MAX_REQUESTS: integerEnvVar(1, 1_000_000, 600),
    // Object storage (src/integrations/storage/). The provider that implements the port.
    STORAGE_PROVIDER: z
      .enum(STORAGE_PROVIDERS, {
        error: `expected one of ${STORAGE_PROVIDERS.join(', ')}`,
      })
      .default('s3'),
    // The storage endpoint, for an S3-compatible service other than the provider's own
    // (a local MinIO). Unset or empty: the provider's endpoint for the region.
    STORAGE_ENDPOINT: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string()
        .refine(isHttpBaseUrl, { error: HTTP_BASE_URL_EXPECTED })
        .optional(),
    ),
    STORAGE_REGION: z
      .string({ error: `required: ${STORAGE_REGION_EXPECTED}` })
      .regex(/^[a-z0-9-]+$/, { error: STORAGE_REGION_EXPECTED }),
    // Path-style addressing (endpoint/bucket/key) instead of a bucket subdomain; MinIO
    // and most S3-compatible services need true.
    STORAGE_FORCE_PATH_STYLE: z
      .enum(['true', 'false'], { error: 'expected true or false' })
      .default('false')
      .transform((value) => value === 'true'),
    // Required, no default: credentials only come from the environment.
    STORAGE_ACCESS_KEY_ID: z
      .string({ error: 'required: the storage access key id' })
      .min(1, { error: 'required: the storage access key id' }),
    STORAGE_SECRET_ACCESS_KEY: z
      .string({ error: 'required: the storage secret access key' })
      .min(1, { error: 'required: the storage secret access key' }),
    // Two buckets, never one with prefixes: public objects are readable anonymously
    // (later through a CDN), private ones only through a presigned URL.
    STORAGE_PUBLIC_BUCKET: z
      .string({ error: `required: ${BUCKET_NAME_EXPECTED}` })
      .refine(isBucketName, { error: BUCKET_NAME_EXPECTED }),
    STORAGE_PRIVATE_BUCKET: z
      .string({ error: `required: ${BUCKET_NAME_EXPECTED}` })
      .refine(isBucketName, { error: BUCKET_NAME_EXPECTED }),
    // Where public objects are read from: `<base>/<object key>` (the CDN, or the public
    // bucket's own URL).
    STORAGE_PUBLIC_BASE_URL: z
      .string({ error: `required: ${HTTP_BASE_URL_EXPECTED}` })
      .refine(isHttpBaseUrl, { error: HTTP_BASE_URL_EXPECTED }),
    // How long a presigned upload (POST) and a presigned download (GET) stay valid.
    STORAGE_UPLOAD_URL_EXPIRY_SECONDS: integerEnvVar(60, 3_600, 300),
    STORAGE_DOWNLOAD_URL_EXPIRY_SECONDS: integerEnvVar(60, 86_400, 300),
    // How long an upload may stay unconfirmed before the cleanup removes it, and how
    // often the cleanup runs (src/modules/media/).
    MEDIA_PENDING_UPLOAD_TTL_SECONDS: integerEnvVar(300, 604_800, 3_600),
    MEDIA_CLEANUP_INTERVAL_SECONDS: integerEnvVar(60, 86_400, 900),
    // The sms providers (src/integrations/sms/), comma-separated, in the order they are
    // tried: a retryable failure moves to the next. Unset or empty: log outside
    // NODE_ENV=production, none under it, staging included (the sms integration then
    // refuses to start). log is refused when DEPLOYMENT_ENV is production.
    SMS_PROVIDERS: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string()
        .optional()
        .transform((value) =>
          value
            ?.split(',')
            .map((name) => name.trim())
            .filter((name) => name !== ''),
        )
        .pipe(
          z
            .array(z.enum(SMS_PROVIDERS, { error: SMS_PROVIDERS_EXPECTED }))
            .optional(),
        ),
    ),
    // How long one provider call may take before it counts as a retryable failure and
    // the next provider is tried. Each provider gets the whole time.
    SMS_PROVIDER_TIMEOUT_MS: integerEnvVar(500, 30_000, 5_000),
    DELIVERY_PROVIDER: z.enum(DELIVERY_PROVIDERS).default('manual'),
    TWILIO_ACCOUNT_SID: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string()
        .regex(/^AC[0-9a-fA-F]{32}$/, {
          error: 'expected AC followed by 32 hexadecimal characters',
        })
        .optional(),
    ),
    TWILIO_AUTH_TOKEN: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string()
        .regex(/^[0-9a-fA-F]{32}$/, {
          error: 'expected 32 hexadecimal characters',
        })
        .optional(),
    ),
    TWILIO_MESSAGING_SERVICE_SID: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string()
        .regex(/^MG[0-9a-fA-F]{32}$/, {
          error: 'expected MG followed by 32 hexadecimal characters',
        })
        .optional(),
    ),
    TWILIO_VERIFY_SERVICE_SID: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string()
        .regex(/^VA[0-9a-fA-F]{32}$/, {
          error: 'expected VA followed by 32 hexadecimal characters',
        })
        .optional(),
    ),
    PAYMENT_PROVIDER: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.enum(['fake', 'geidea']).optional(),
    ),
    WEB_PUBLIC_BASE_URL: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .url({ protocol: /^https$/u })
        .refine((value) => {
          const url = new URL(value);
          return value === url.origin || value === url.origin + '/';
        })
        .optional(),
    ),
    // The dashboard's public origin (https, no path or trailing slash): the links in the
    // vendor application emails (vendor-emails.md §5). Unset or empty: production's.
    DASHBOARD_PUBLIC_BASE_URL: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .url({ protocol: /^https$/u })
        .refine((value) => value === new URL(value).origin, {
          error: 'expected an https origin with no path or trailing slash',
        })
        .default('https://dashboard.jazla-sa.com'),
    ),
    // Mail (src/integrations/mail/). Unset or empty RESEND_API_KEY: mail is written to the
    // log instead of sent. EMAIL_FROM is the sender, `Name <address>` or an address on a
    // domain verified with the provider; required once the key is set.
    RESEND_API_KEY: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().optional(),
    ),
    EMAIL_FROM: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string()
        .regex(/^[^<>@\s]+@[^<>@\s]+$|^[^<>]+ <[^<>@\s]+@[^<>@\s]+>$/u, {
          error: 'expected an email address, or Name <address>',
        })
        .optional(),
    ),
    // Sentry error reporting (src/infra/error-reporting/). Unset or empty: off.
    SENTRY_DSN: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.url({ protocol: /^https$/u }).optional(),
    ),
    PAYMENTS_PUBLIC_BASE_URL: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.url({ protocol: /^https?$/u }).optional(),
    ),
    // Geidea Checkout v2 (src/integrations/payments/providers/geidea.provider.ts). The
    // merchant public key and API password: required when PAYMENT_PROVIDER is geidea.
    // When both are set the provider is registered even if PAYMENT_PROVIDER moved away,
    // so attempts already taken by Geidea can still be checked and refunded. The two
    // URLs default to the KSA environment (src/config/geidea.config.ts).
    GEIDEA_PUBLIC_KEY: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().min(1).optional(),
    ),
    GEIDEA_API_PASSWORD: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.string().min(1).optional(),
    ),
    GEIDEA_BASE_URL: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.url({ protocol: /^https?$/u }).optional(),
    ),
    GEIDEA_HPP_BASE_URL: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z.url({ protocol: /^https?$/u }).optional(),
    ),
    // Development and staging only: a failed Geidea session also logs the request's field
    // names and its timestamp, URLs, currency and amount (never keys or the signature).
    GEIDEA_SESSION_DIAGNOSTICS: z
      .enum(['true', 'false'], { error: 'expected true or false' })
      .optional()
      .transform((value) =>
        value === undefined ? undefined : value === 'true',
      ),
    // Authentication (src/modules/auth/). The key that signs access tokens (HS256) and
    // its id, which goes in each token's header. Required in production; elsewhere an
    // unset secret is a random value made at startup, so tokens end with the process.
    AUTH_ACCESS_TOKEN_SECRET: optionalSecret(),
    AUTH_ACCESS_TOKEN_KEY_ID: keyId().default('1'),
    // The previous signing key, still accepted while a rotation is under way: move the
    // old secret and id here, give the new key a new id, and remove these once every
    // token signed with the old key has expired (AUTH_ACCESS_TOKEN_TTL_SECONDS).
    AUTH_ACCESS_TOKEN_PREVIOUS_SECRET: optionalSecret(),
    AUTH_ACCESS_TOKEN_PREVIOUS_KEY_ID: z.preprocess(
      (value) => (value === '' ? undefined : value),
      keyId().optional(),
    ),
    // The secret that hashes verification codes and the phone numbers in rate limit
    // keys (HMAC). Required in production, random elsewhere when unset.
    AUTH_OTP_SECRET: optionalSecret(),
    // How long an access token and a refresh token live, in seconds.
    AUTH_ACCESS_TOKEN_TTL_SECONDS: integerEnvVar(60, 3_600, 900),
    AUTH_REFRESH_TOKEN_TTL_SECONDS: integerEnvVar(86_400, 7_776_000, 2_592_000),
    // A verification code: how long it lives, how many attempts it allows, its number
    // of digits, and how long a client waits before asking for another.
    AUTH_OTP_DELIVERY: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .enum(AUTH_OTP_DELIVERIES, { error: AUTH_OTP_DELIVERY_EXPECTED })
        .default('local'),
    ),
    AUTH_OTP_TTL_SECONDS: integerEnvVar(60, 900, 300),
    AUTH_OTP_MAX_ATTEMPTS: integerEnvVar(1, 10, 5),
    AUTH_OTP_LENGTH: integerEnvVar(4, 8, 6),
    AUTH_OTP_RESEND_WAIT_SECONDS: integerEnvVar(1, 600, 60),
    // The verification code limits. Per client address: requests and verifications in
    // each window. Per phone number: requests in a short window, and per day.
    AUTH_OTP_REQUEST_ADDRESS_LIMIT: integerEnvVar(1, 10_000, 30),
    AUTH_OTP_VERIFY_ADDRESS_LIMIT: integerEnvVar(1, 10_000, 30),
    AUTH_OTP_ADDRESS_WINDOW_SECONDS: integerEnvVar(60, 86_400, 600),
    AUTH_OTP_PHONE_LIMIT: integerEnvVar(1, 100, 3),
    AUTH_OTP_PHONE_WINDOW_SECONDS: integerEnvVar(60, 86_400, 600),
    AUTH_OTP_PHONE_DAILY_LIMIT: integerEnvVar(1, 1_000, 10),
    // Vendors (src/modules/vendors/). The key that encrypts IBANs (AES-256-GCM), and its
    // id, stored with each ciphertext. Required in production; elsewhere an unset key is
    // random at startup, so IBANs stored by an earlier process cannot be decrypted (only
    // their last four characters are ever shown).
    VENDORS_IBAN_KEY: z.preprocess(
      (value) => (value === '' ? undefined : value),
      z
        .string()
        .refine(isAes256KeyBase64, { error: VENDORS_IBAN_KEY_EXPECTED })
        .optional(),
    ),
    VENDORS_IBAN_KEY_ID: keyId().default('1'),
    // Review accounts: phone:code pairs whose code is fixed and never sent by SMS, for
    // the app stores' reviewers. Empty by default.
    AUTH_REVIEW_ACCOUNTS: z
      .string()
      .default('')
      .transform((value, context) => {
        const accounts = parseReviewAccounts(value);
        if (accounts === null) {
          context.addIssue({
            code: 'custom',
            message: AUTH_REVIEW_ACCOUNTS_EXPECTED,
          });
          return z.NEVER;
        }
        return accounts;
      }),
  })
  .superRefine((env, context) => {
    if (
      env.PUSH_PROVIDER === 'fcm' &&
      env.FIREBASE_SERVICE_ACCOUNT_JSON === undefined
    ) {
      context.addIssue({
        code: 'custom',
        path: ['FIREBASE_SERVICE_ACCOUNT_JSON'],
        message: 'required when PUSH_PROVIDER=fcm',
      });
    }
  })
  .superRefine((env, context) => {
    if (env.NODE_ENV === 'production') {
      if (
        env.DEPLOYMENT_ENV !== 'staging' &&
        env.DEPLOYMENT_ENV !== 'production'
      ) {
        context.addIssue({
          code: 'custom',
          path: ['DEPLOYMENT_ENV'],
          message: DEPLOYMENT_ENV_IN_PRODUCTION,
        });
      }
    } else if (
      env.DEPLOYMENT_ENV !== undefined &&
      env.DEPLOYMENT_ENV !== 'development'
    ) {
      context.addIssue({
        code: 'custom',
        path: ['DEPLOYMENT_ENV'],
        message: DEPLOYMENT_ENV_OUTSIDE_PRODUCTION,
      });
    }
  })
  .superRefine((env, context) => {
    for (const variable of [
      'AUTH_ACCESS_TOKEN_SECRET',
      'AUTH_OTP_SECRET',
    ] as const) {
      if (env.NODE_ENV === 'production' && env[variable] === undefined) {
        context.addIssue({
          code: 'custom',
          path: [variable],
          message: AUTH_SECRET_IN_PRODUCTION,
        });
      }
    }
    if (env.NODE_ENV === 'production' && env.VENDORS_IBAN_KEY === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['VENDORS_IBAN_KEY'],
        message: VENDORS_IBAN_KEY_IN_PRODUCTION,
      });
    }
    if (
      env.AUTH_OTP_SECRET !== undefined &&
      env.AUTH_OTP_SECRET === env.AUTH_ACCESS_TOKEN_SECRET
    ) {
      context.addIssue({
        code: 'custom',
        path: ['AUTH_OTP_SECRET'],
        message: AUTH_SECRETS_DIFFER,
      });
    }
    if (
      (env.AUTH_ACCESS_TOKEN_PREVIOUS_SECRET === undefined) !==
      (env.AUTH_ACCESS_TOKEN_PREVIOUS_KEY_ID === undefined)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['AUTH_ACCESS_TOKEN_PREVIOUS_SECRET'],
        message: AUTH_PREVIOUS_KEY_TOGETHER,
      });
    }
    if (
      env.AUTH_ACCESS_TOKEN_PREVIOUS_KEY_ID === env.AUTH_ACCESS_TOKEN_KEY_ID
    ) {
      context.addIssue({
        code: 'custom',
        path: ['AUTH_ACCESS_TOKEN_PREVIOUS_KEY_ID'],
        message: AUTH_PREVIOUS_KEY_ID_DIFFERS,
      });
    }
    if (
      env.AUTH_REVIEW_ACCOUNTS.some(
        (account) => account.code.length !== env.AUTH_OTP_LENGTH,
      )
    ) {
      context.addIssue({
        code: 'custom',
        path: ['AUTH_REVIEW_ACCOUNTS'],
        message: AUTH_REVIEW_CODE_LENGTH,
      });
    }
    if (env.AUTH_OTP_DELIVERY === 'twilio_verify') {
      for (const variable of [
        'TWILIO_ACCOUNT_SID',
        'TWILIO_AUTH_TOKEN',
        'TWILIO_VERIFY_SERVICE_SID',
      ] as const) {
        if (env[variable] === undefined) {
          context.addIssue({
            code: 'custom',
            path: [variable],
            message: 'required when AUTH_OTP_DELIVERY is twilio_verify',
          });
        }
      }
      if (env.AUTH_OTP_LENGTH !== 6) {
        context.addIssue({
          code: 'custom',
          path: ['AUTH_OTP_LENGTH'],
          message: TWILIO_VERIFY_LENGTH,
        });
      }
    }
  })
  .superRefine((env, context) => {
    if (env.NODE_ENV === 'production' && env.TRUST_PROXY_HOPS === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['TRUST_PROXY_HOPS'],
        message: TRUST_PROXY_HOPS_IN_PRODUCTION,
      });
    }
    if (
      env.NODE_ENV === 'production' &&
      env.QUEUE_WORKERS_ENABLED === undefined
    ) {
      context.addIssue({
        code: 'custom',
        path: ['QUEUE_WORKERS_ENABLED'],
        message: QUEUE_WORKERS_IN_PRODUCTION,
      });
    }
    if (
      env.NODE_ENV === 'production' &&
      env.CORS_ORIGINS.includes(CORS_WILDCARD)
    ) {
      context.addIssue({
        code: 'custom',
        path: ['CORS_ORIGINS'],
        message: CORS_WILDCARD_IN_PRODUCTION,
      });
    }
    if (env.STORAGE_PUBLIC_BUCKET === env.STORAGE_PRIVATE_BUCKET) {
      context.addIssue({
        code: 'custom',
        path: ['STORAGE_PRIVATE_BUCKET'],
        message: PRIVATE_BUCKET_SEPARATE,
      });
    }
    if (
      env.MEDIA_PENDING_UPLOAD_TTL_SECONDS <=
      env.STORAGE_UPLOAD_URL_EXPIRY_SECONDS
    ) {
      context.addIssue({
        code: 'custom',
        path: ['MEDIA_PENDING_UPLOAD_TTL_SECONDS'],
        message: PENDING_TTL_AFTER_UPLOAD_EXPIRY,
      });
    }
  })
  .superRefine((env, context) => {
    const smsProviders = env.SMS_PROVIDERS ?? [];
    if (
      env.GEIDEA_SESSION_DIAGNOSTICS === true &&
      env.DEPLOYMENT_ENV === 'production'
    ) {
      context.addIssue({
        code: 'custom',
        path: ['GEIDEA_SESSION_DIAGNOSTICS'],
        message: 'Geidea session diagnostics are unavailable in production',
      });
    }
    if (env.PAYMENT_PROVIDER === 'geidea') {
      for (const key of [
        'GEIDEA_PUBLIC_KEY',
        'GEIDEA_API_PASSWORD',
        'PAYMENTS_PUBLIC_BASE_URL',
      ] as const) {
        if (env[key] === undefined) {
          context.addIssue({
            code: 'custom',
            path: [key],
            message: 'required when PAYMENT_PROVIDER is geidea',
          });
        }
      }
      if (
        env.PAYMENTS_PUBLIC_BASE_URL !== undefined &&
        !env.PAYMENTS_PUBLIC_BASE_URL.startsWith('https://')
      ) {
        context.addIssue({
          code: 'custom',
          path: ['PAYMENTS_PUBLIC_BASE_URL'],
          message:
            'must be a public https:// origin when PAYMENT_PROVIDER is geidea',
        });
      }
    }
    if (
      env.PAYMENT_PROVIDER === 'fake' &&
      env.DEPLOYMENT_ENV === 'production'
    ) {
      context.addIssue({
        code: 'custom',
        path: ['PAYMENT_PROVIDER'],
        message: 'fake payments are unavailable in production',
      });
    }
    if (
      env.PAYMENT_PROVIDER === 'fake' &&
      env.PAYMENTS_PUBLIC_BASE_URL === undefined
    ) {
      context.addIssue({
        code: 'custom',
        path: ['PAYMENTS_PUBLIC_BASE_URL'],
        message: 'required when PAYMENT_PROVIDER is fake',
      });
    }
    if (new Set(smsProviders).size !== smsProviders.length) {
      context.addIssue({
        code: 'custom',
        path: ['SMS_PROVIDERS'],
        message: SMS_PROVIDERS_REPEATED,
      });
    }
    // A real provider failing must never silently fall back to showing codes in the app.
    if (
      env.DEPLOYMENT_ENV === 'production' &&
      smsProviders.includes('log') &&
      smsProviders.length > 1
    ) {
      context.addIssue({
        code: 'custom',
        path: ['SMS_PROVIDERS'],
        message: SMS_LOG_FALLBACK_IN_PRODUCTION,
      });
    }
    if (
      env.STORAGE_PROVIDER === 'disabled' &&
      env.DEPLOYMENT_ENV === 'production'
    ) {
      context.addIssue({
        code: 'custom',
        path: ['STORAGE_PROVIDER'],
        message: STORAGE_DISABLED_IN_PRODUCTION,
      });
    }
    if (env.RESEND_API_KEY !== undefined && env.EMAIL_FROM === undefined) {
      context.addIssue({
        code: 'custom',
        path: ['EMAIL_FROM'],
        message: 'required when RESEND_API_KEY is set',
      });
    }
    for (const { provider, variable } of findMissingProviderVariables(
      smsProviders,
      SMS_PROVIDER_VARIABLES,
      env,
    )) {
      context.addIssue({
        code: 'custom',
        path: [variable],
        message: `required when SMS_PROVIDERS lists ${provider}`,
      });
    }
  })
  .transform((env) => ({
    ...env,
    DEPLOYMENT_ENV: env.DEPLOYMENT_ENV ?? ('development' as const),
    SMS_PROVIDERS:
      env.SMS_PROVIDERS ??
      (env.NODE_ENV === 'production' ? [] : ['log' as const]),
    TRUST_PROXY_HOPS: env.TRUST_PROXY_HOPS ?? 0,
    QUEUE_WORKERS_ENABLED: env.QUEUE_WORKERS_ENABLED ?? true,
    // Outside production an unset secret is random: nothing to copy into the repository.
    AUTH_ACCESS_TOKEN_SECRET:
      env.AUTH_ACCESS_TOKEN_SECRET ?? randomBytes(48).toString('base64url'),
    AUTH_OTP_SECRET:
      env.AUTH_OTP_SECRET ?? randomBytes(48).toString('base64url'),
    VENDORS_IBAN_KEY:
      env.VENDORS_IBAN_KEY ?? randomBytes(32).toString('base64'),
  }));
