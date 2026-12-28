import type { Env } from './env.type';
import { loadEnv } from './load-env';
import { validateEnv } from './validate-env';

jest.mock('./validate-env');

const validated: Env = {
  NODE_ENV: 'test',
  DELIVERY_PROVIDER: 'manual',
  WELCOME_PUSH: 'off',
  PUSH_PROVIDER: 'log',
  FIREBASE_SERVICE_ACCOUNT_JSON: undefined,
  DEPLOYMENT_ENV: 'development',
  PORT: 3000,
  SHUTDOWN_DEADLINE_MS: 28_000,
  LOG_LEVEL: 'info',
  DATABASE_URL:
    'postgresql://example-user:example-password@localhost:5432/example',
  REDIS_URL: 'redis://localhost:6379/0',
  DATABASE_POOL_SIZE: 10,
  DATABASE_CONNECTION_TIMEOUT_MS: 5_000,
  DATABASE_TRANSACTION_TIMEOUT_MS: 5_000,
  DATABASE_TRANSACTION_MAX_WAIT_MS: 2_000,
  DATABASE_ISOLATION_LEVEL: 'ReadCommitted',
  API_DOCS_ENABLED: undefined,
  GEIDEA_SESSION_DIAGNOSTICS: undefined,
  CORS_ORIGINS: [],
  TRUST_PROXY_HOPS: 0,
  QUEUE_WORKERS_ENABLED: true,
  REDIS_KEY_PREFIX: 'jazla',
  REQUEST_BODY_LIMIT_KB: 100,
  RATE_LIMIT_WINDOW_MS: 60_000,
  RATE_LIMIT_MAX_REQUESTS: 300,
  RATE_LIMIT_PRE_ROUTING_MAX_REQUESTS: 600,
  STORAGE_PROVIDER: 's3',
  STORAGE_ENDPOINT: undefined,
  STORAGE_REGION: 'us-east-1',
  STORAGE_FORCE_PATH_STYLE: false,
  STORAGE_ACCESS_KEY_ID: 'example-access-key',
  STORAGE_SECRET_ACCESS_KEY: 'example-secret-key',
  STORAGE_PUBLIC_BUCKET: 'example-public',
  STORAGE_PRIVATE_BUCKET: 'example-private',
  STORAGE_PUBLIC_BASE_URL: 'https://cdn.example.com/media',
  STORAGE_UPLOAD_URL_EXPIRY_SECONDS: 300,
  STORAGE_DOWNLOAD_URL_EXPIRY_SECONDS: 300,
  MEDIA_PENDING_UPLOAD_TTL_SECONDS: 3_600,
  SMS_PROVIDERS: ['log'],
  SMS_PROVIDER_TIMEOUT_MS: 5_000,
  MEDIA_CLEANUP_INTERVAL_SECONDS: 900,
  AUTH_ACCESS_TOKEN_SECRET: 'example-access-token-secret-of-enough-length',
  AUTH_ACCESS_TOKEN_KEY_ID: '1',
  AUTH_ACCESS_TOKEN_PREVIOUS_SECRET: undefined,
  AUTH_ACCESS_TOKEN_PREVIOUS_KEY_ID: undefined,
  AUTH_OTP_SECRET: 'example-otp-secret-of-enough-length-too',
  // base64 of `example-iban-key-not-a-real-key!`.
  VENDORS_IBAN_KEY: 'ZXhhbXBsZS1pYmFuLWtleS1ub3QtYS1yZWFsLWtleSE=',
  VENDORS_IBAN_KEY_ID: '1',
  DASHBOARD_PUBLIC_BASE_URL: 'https://dashboard.jazla-sa.com',
  AUTH_ACCESS_TOKEN_TTL_SECONDS: 900,
  AUTH_REFRESH_TOKEN_TTL_SECONDS: 2_592_000,
  AUTH_OTP_DELIVERY: 'local',
  AUTH_OTP_TTL_SECONDS: 300,
  AUTH_OTP_MAX_ATTEMPTS: 5,
  AUTH_OTP_LENGTH: 6,
  AUTH_OTP_RESEND_WAIT_SECONDS: 60,
  AUTH_OTP_REQUEST_ADDRESS_LIMIT: 30,
  AUTH_OTP_VERIFY_ADDRESS_LIMIT: 30,
  AUTH_OTP_ADDRESS_WINDOW_SECONDS: 600,
  AUTH_OTP_PHONE_LIMIT: 3,
  AUTH_OTP_PHONE_WINDOW_SECONDS: 600,
  AUTH_OTP_PHONE_DAILY_LIMIT: 10,
  AUTH_REVIEW_ACCOUNTS: [],
};

describe('loadEnv', () => {
  it('validates once and returns the same result to every caller', () => {
    jest.mocked(validateEnv).mockReturnValue(validated);

    const first = loadEnv();

    expect(first).toBe(validated);
    expect(loadEnv()).toBe(first);
    expect(validateEnv).toHaveBeenCalledTimes(1);
  });
});
