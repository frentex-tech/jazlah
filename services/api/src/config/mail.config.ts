import { registerAs } from '@nestjs/config';
import { loadEnv } from './load-env';

/**
 * The `mail` namespace: the provider credentials of the mail integration
 * (`src/integrations/mail/`). No key means mail is written to the log, not sent. Inject
 * with `@Inject(mailConfig.KEY) config: MailConfig`.
 */
export const mailConfig = registerAs('mail', () => {
  const env = loadEnv();
  return {
    from: env.EMAIL_FROM,
    /** How long one provider call may take before the service gives up on it. */
    providerTimeoutMs: 10_000,
    resend: {
      apiKey: env.RESEND_API_KEY,
      endpoint: 'https://api.resend.com',
    },
  };
});
