import { registerAs } from '@nestjs/config';
import { loadEnv } from './load-env';

export const paymentsConfig = registerAs('payments', () => {
  const env = loadEnv();
  return {
    ...(env.WEB_PUBLIC_BASE_URL ? { webBaseUrl: env.WEB_PUBLIC_BASE_URL } : {}),
    activeProvider: env.PAYMENT_PROVIDER,
    publicBaseUrl: env.PAYMENTS_PUBLIC_BASE_URL,
    deploymentEnv: env.DEPLOYMENT_ENV,
  };
});
