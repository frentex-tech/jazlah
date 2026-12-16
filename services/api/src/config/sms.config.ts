import { registerAs } from '@nestjs/config';
import { loadEnv } from './load-env';

/**
 * The `sms` namespace: the providers of the sms integration (`src/integrations/sms/`),
 * in the order they are tried, and how long each provider call may take. Inject with
 * `@Inject(smsConfig.KEY) config: SmsConfig`.
 */
export const smsConfig = registerAs('sms', () => {
  const env = loadEnv();
  return {
    deploymentEnv: env.DEPLOYMENT_ENV,
    providers: env.SMS_PROVIDERS,
    providerTimeoutMs: env.SMS_PROVIDER_TIMEOUT_MS,
    twilio: {
      accountSid: env.TWILIO_ACCOUNT_SID,
      authToken: env.TWILIO_AUTH_TOKEN,
      messagingServiceSid: env.TWILIO_MESSAGING_SERVICE_SID,
      verifyServiceSid: env.TWILIO_VERIFY_SERVICE_SID,
      endpoint: 'https://api.twilio.com/2010-04-01',
      verifyEndpoint: 'https://verify.twilio.com/v2',
    },
  };
});
