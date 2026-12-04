import { registerAs } from '@nestjs/config';
import { loadEnv } from './load-env';
export const pushConfig = registerAs('push', () => ({
  provider: loadEnv().PUSH_PROVIDER,
  deploymentEnv: loadEnv().DEPLOYMENT_ENV,
}));
