import { registerAs } from '@nestjs/config';
import { loadEnv } from './load-env';
export const pushConfig = registerAs('push', () => ({
  provider: loadEnv().PUSH_PROVIDER,
  serviceAccount: loadEnv().FIREBASE_SERVICE_ACCOUNT_JSON,
  deploymentEnv: loadEnv().DEPLOYMENT_ENV,
}));
