import { registerAs } from '@nestjs/config';
import { loadEnv } from './load-env';

export const paymentsConfig = registerAs('payments', () => {
  const env = loadEnv();
  return {
    activeProvider: env.PAYMENT_PROVIDER,
    publicBaseUrl: env.PAYMENTS_PUBLIC_BASE_URL,
    deploymentEnv: env.DEPLOYMENT_ENV,
  };
});
