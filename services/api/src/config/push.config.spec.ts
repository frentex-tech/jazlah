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
    'PUSH_PROVIDER',
  );
  expect(() => validateEnv({ ...input, PUSH_PROVIDER: 'unknown' })).toThrow(
    'PUSH_PROVIDER',
  );
});
