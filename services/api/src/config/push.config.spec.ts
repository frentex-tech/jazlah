import { generateKeyPairSync } from 'node:crypto';
import { validateEnv } from './validate-env';
const input = {
  DATABASE_URL: 'postgresql://localhost/example',
  REDIS_URL: 'redis://localhost:6379',
  STORAGE_PROVIDER: 'disabled',
};
it('accepts log, defaults empty to log and refuses unknown providers', () => {
  expect(validateEnv({ ...input, PUSH_PROVIDER: 'log' }).PUSH_PROVIDER).toBe(
    'log',
  );
  expect(validateEnv({ ...input, PUSH_PROVIDER: '' }).PUSH_PROVIDER).toBe(
    'log',
  );
  expect(() => validateEnv({ ...input, PUSH_PROVIDER: 'fcm' })).toThrow(
    'FIREBASE_SERVICE_ACCOUNT_JSON: required when PUSH_PROVIDER=fcm',
  );
  expect(() => validateEnv({ ...input, PUSH_PROVIDER: 'unknown' })).toThrow(
    'PUSH_PROVIDER',
  );
});

it('validates and decodes a service-account JSON key without exposing invalid input', () => {
  const { privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pem = privateKey.export({ type: 'pkcs8', format: 'pem' }).toString();
  const account = {
    type: 'service_account',
    project_id: 'test-project',
    client_email: 'push@test-project.example',
    private_key: pem,
  };
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString('base64');
  const config = { ...input, PUSH_PROVIDER: 'fcm' };
  expect(
    validateEnv({ ...config, FIREBASE_SERVICE_ACCOUNT_JSON: encode(account) })
      .FIREBASE_SERVICE_ACCOUNT_JSON,
  ).toEqual({
    projectId: account.project_id,
    clientEmail: account.client_email,
    privateKey: pem,
  });
  for (const invalid of [
    JSON.stringify(account),
    encode({ ...account, private_key: 'bad-key' }),
    'not-base64',
  ]) {
    expect(() =>
      validateEnv({ ...config, FIREBASE_SERVICE_ACCOUNT_JSON: invalid }),
    ).toThrow(
      /^Invalid environment configuration[\s\S]*FIREBASE_SERVICE_ACCOUNT_JSON: expected base64-encoded Firebase service-account JSON with an RSA private key[\s]*$/,
    );
  }
});
