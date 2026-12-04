import { Module } from '@nestjs/common';
import { pushConfig } from '@config/push.config';
import { NOTIFICATION_PROVIDER, type NotificationProvider } from './push.port';
import { FcmPushProvider } from './providers/fcm.provider';
import { LogPushProvider } from './providers/log.provider';
import { PushConfigurationError } from './push.errors';
import { PushService } from './push.service';
@Module({
  providers: [
    PushService,
    {
      provide: NOTIFICATION_PROVIDER,
      inject: [pushConfig.KEY],
      useFactory: (config: ReturnType<typeof pushConfig>) =>
        PushModule.providerFor(config),
    },
  ],
  exports: [PushService],
})
export class PushModule {
  static providerFor(
    config: ReturnType<typeof pushConfig>,
  ): NotificationProvider {
    if (config.provider === 'fcm') {
      if (!config.serviceAccount)
        throw new PushConfigurationError(
          'FIREBASE_SERVICE_ACCOUNT_JSON is required when PUSH_PROVIDER=fcm',
        );
      return FcmPushProvider.fromServiceAccount(config.serviceAccount);
    }
    if (config.deploymentEnv === 'production')
      throw new PushConfigurationError(
        'log push is unavailable in production; set PUSH_PROVIDER=fcm',
      );
    return new LogPushProvider();
  }
}
