import { registerAs } from '@nestjs/config';
import { loadEnv } from './load-env';

export const deliveryConfig = registerAs('delivery', () => ({
  activeProvider: String(loadEnv().DELIVERY_PROVIDER),
}));
