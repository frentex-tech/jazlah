import { pushConfig } from './push.config';
import { welcomePushConfig } from './welcome-push.config';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { appConfig } from './app.config';
import { authConfig } from './auth.config';
import { databaseConfig } from './database.config';
import { httpConfig } from './http.config';
import { loggerConfig } from './logger.config';
import { mediaConfig } from './media.config';
import { queueConfig } from './queue.config';
import { rateLimitConfig } from './rate-limit.config';
import { redisConfig } from './redis.config';
import { mailConfig } from './mail.config';
import { smsConfig } from './sms.config';
import { paymentsConfig } from './payments.config';
import { geideaConfig } from './geidea.config';
import { storageConfig } from './storage.config';
import { vendorsConfig } from './vendors.config';
import { deliveryConfig } from './delivery.config';

/**
 * Loads `.env` files into the environment and provides the typed namespaces
 * globally. The namespaces share one validated environment (`load-env.ts`), so an
 * invalid environment stops the application before it listens.
 */
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [
        appConfig,
        loggerConfig,
        databaseConfig,
        redisConfig,
        queueConfig,
        httpConfig,
        rateLimitConfig,
        storageConfig,
        mediaConfig,
        smsConfig,
        mailConfig,
        pushConfig,
        welcomePushConfig,
        paymentsConfig,
        geideaConfig,
        authConfig,
        vendorsConfig,
        deliveryConfig,
      ],
    }),
  ],
})
export class AppConfigModule {}
