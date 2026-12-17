import { registerAs } from '@nestjs/config';
import { loadEnv } from './load-env';
/** WELCOME_PUSH=on sends the welcome series on a customer's first device registration. */
export const welcomePushConfig = registerAs('welcomePush', () => ({
  enabled: loadEnv().WELCOME_PUSH === 'on',
}));
