import { registerAs } from '@nestjs/config';
import { loadEnv } from './load-env';

/** Geidea Checkout v2, KSA environment unless overridden (docs.geidea.net). */
export const geideaConfig = registerAs('geidea', () => {
  const env = loadEnv();
  return {
    publicKey: env.GEIDEA_PUBLIC_KEY,
    apiPassword: env.GEIDEA_API_PASSWORD,
    baseUrl: env.GEIDEA_BASE_URL ?? 'https://api.ksamerchant.geidea.net',
    hppBaseUrl: env.GEIDEA_HPP_BASE_URL ?? 'https://www.ksamerchant.geidea.net',
    sessionDiagnostics: env.GEIDEA_SESSION_DIAGNOSTICS === true,
  };
});
