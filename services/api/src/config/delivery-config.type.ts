import type { ConfigType } from '@nestjs/config';
import type { deliveryConfig } from './delivery.config';

export type DeliveryConfig = ConfigType<typeof deliveryConfig>;
