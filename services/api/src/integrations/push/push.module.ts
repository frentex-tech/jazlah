import { Module } from '@nestjs/common';
import { pushConfig } from '@config/push.config';
import { NOTIFICATION_PROVIDER, type NotificationProvider } from './push.port';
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
    if (config.deploymentEnv === 'production')
      throw new PushConfigurationError();
    return { log: () => new LogPushProvider() }[config.provider]();
  }
}
