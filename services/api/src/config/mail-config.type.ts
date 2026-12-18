import type { ConfigType } from '@nestjs/config';
import type { mailConfig } from './mail.config';

export type MailConfig = ConfigType<typeof mailConfig>;
