import type { ConfigType } from '@nestjs/config';
import type { geideaConfig } from './geidea.config';

export type GeideaConfig = ConfigType<typeof geideaConfig>;
