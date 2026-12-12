// Writes services/api/.env for a production-like local run (git-ignored, never commit it).
// It mirrors deploy/production/compose.yml, except: the rate limits are raised so the tests
// measure the app and not the limiter, and 300 generated review accounts sign in without SMS.
// Usage: node local-env.mjs [--force]
import { randomBytes, randomInt } from 'node:crypto';
import { existsSync, writeFileSync } from 'node:fs';

const target = new URL('../services/api/.env', import.meta.url);
if (existsSync(target) && !process.argv.includes('--force')) {
  console.error('services/api/.env exists. Pass --force to replace it.');
  process.exit(1);
}

const secret = (bytes) => randomBytes(bytes).toString('base64');
// Phones no real person has (055 500 0xxx), one fixed random code for all of them.
const code = String(randomInt(100000, 1000000));
const accounts = Array.from(
  { length: 300 },
  (_, i) => `05550${String(i).padStart(5, '0')}:${code}`,
).join(',');

// Own containers and ports (compose project jazla-perf): the load test never touches the
// development database other work uses.
const env = {
  NODE_ENV: 'production',
  // Staging = production rules, but allows SMS_PROVIDERS=log and the fake payment provider.
  DEPLOYMENT_ENV: 'staging',
  PORT: 3000,
  LOG_LEVEL: 'info',
  TRUST_PROXY_HOPS: 0,
  DATABASE_URL: 'postgresql://jazla:jazla@localhost:5444/jazla',
  REDIS_URL: 'redis://localhost:6390/0',
  REDIS_KEY_PREFIX: 'jazla',
  // As in production: the API process serves HTTP only, a second process runs the queues.
  QUEUE_WORKERS_ENABLED: 'false',
  STORAGE_PROVIDER: 's3',
  STORAGE_ENDPOINT: 'http://localhost:9012',
  STORAGE_REGION: 'us-east-1',
  STORAGE_FORCE_PATH_STYLE: 'true',
  STORAGE_ACCESS_KEY_ID: 'jazla',
  STORAGE_SECRET_ACCESS_KEY: 'jazla-local-storage',
  STORAGE_PUBLIC_BUCKET: 'jazla-public',
  STORAGE_PRIVATE_BUCKET: 'jazla-private',
  STORAGE_PUBLIC_BASE_URL: 'http://localhost:9012/jazla-public',
  SMS_PROVIDERS: 'log',
  PAYMENT_PROVIDER: 'fake',
  PAYMENTS_PUBLIC_BASE_URL: 'http://localhost:3000',
  DELIVERY_PROVIDER: 'manual',
  AUTH_ACCESS_TOKEN_SECRET: secret(48),
  AUTH_OTP_SECRET: secret(48),
  VENDORS_IBAN_KEY: secret(32),
  // The whole k6 run (8 minutes) fits in one access token.
  AUTH_ACCESS_TOKEN_TTL_SECONDS: 3600,
  AUTH_REVIEW_ACCOUNTS: accounts,
  // Load-test only: without these every test measures the rate limiter.
  RATE_LIMIT_MAX_REQUESTS: 1000000,
  RATE_LIMIT_PRE_ROUTING_MAX_REQUESTS: 1000000,
  AUTH_OTP_REQUEST_ADDRESS_LIMIT: 10000,
  AUTH_OTP_VERIFY_ADDRESS_LIMIT: 10000,
  AUTH_OTP_PHONE_LIMIT: 100,
  AUTH_OTP_PHONE_DAILY_LIMIT: 1000,
  AUTH_OTP_RESEND_WAIT_SECONDS: 1,
};

writeFileSync(
  target,
  Object.entries(env)
    .map(([key, value]) => `${key}=${value}`)
    .join('\n') + '\n',
  { mode: 0o600 },
);
console.log('Wrote services/api/.env (300 review accounts, secrets not shown).');
