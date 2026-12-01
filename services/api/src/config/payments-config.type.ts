import type { ConfigType } from '@nestjs/config';
import type { paymentsConfig } from './payments.config';

export type PaymentsConfig = ConfigType<typeof paymentsConfig>;
