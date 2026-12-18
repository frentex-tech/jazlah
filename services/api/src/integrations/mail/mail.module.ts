import { Module } from '@nestjs/common';
import { mailConfig } from '@config/mail.config';
import type { MailConfig } from '@config/mail-config.type';
import { LogMailProvider } from './providers/log.provider';
import { ResendMailProvider } from './providers/resend.provider';
import { MAIL_PORTS, type MailPort } from './mail.port';
import { MailService } from './mail.service';

/**
 * The mail integration. One provider today: Resend when RESEND_API_KEY is set (the
 * environment schema then requires EMAIL_FROM), otherwise the log, which sends nothing.
 * A second vendor becomes a provider file, its test and a place in this list (then an
 * ordered MAIL_PROVIDERS setting, as SMS_PROVIDERS); the service already falls back.
 *
 * This is the only file that names provider classes. Tests replace the list with
 * fakes from `@integrations/mail/testing`:
 * `.overrideProvider(MAIL_PORTS).useValue([new FakeMailProvider()])`.
 */
@Module({
  providers: [
    {
      provide: MAIL_PORTS,
      inject: [mailConfig.KEY],
      useFactory: (config: MailConfig): readonly MailPort[] => [
        config.resend.apiKey === undefined
          ? new LogMailProvider()
          : new ResendMailProvider(config),
      ],
    },
    MailService,
  ],
  exports: [MailService],
})
export class MailModule {}
