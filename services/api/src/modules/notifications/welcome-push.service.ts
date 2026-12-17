import { Inject, Injectable, Logger } from '@nestjs/common';
import { welcomePushConfig } from '@config/welcome-push.config';
import { PushService } from '@integrations/push';
import { RedisService } from '@infra/redis/redis.service';

/** Arabic first: the app opens in Arabic. Not promotional, so no marketing consent is needed. */
export const WELCOME_MESSAGES = [
  {
    title: 'أهلًا بك في جزلة 👋',
    body: 'ذبائح ولحوم طازجة تُجهَّز في يوم التوصيل وتوصلك لباب بيتك في مكة والطائف.',
  },
  {
    title: 'طازج يوم الذبح 🥩',
    body: 'اختر ذبيحتك والتقطيع والتغليف، ونجهزها لك في يوم التوصيل.',
  },
] as const;

const SEND_TIMEOUT_MS = 15_000;

/**
 * Sends the welcome series to the first device a customer registers, once per customer.
 * Fire-and-forget after the device is saved; a failure is logged and never reaches the app.
 */
@Injectable()
export class WelcomePushService {
  private readonly logger = new Logger(WelcomePushService.name);

  constructor(
    private readonly push: PushService,
    private readonly redis: RedisService,
    @Inject(welcomePushConfig.KEY)
    private readonly config: { enabled: boolean },
  ) {}

  async onDeviceRegistered(
    userId: string,
    token: string,
    gapMs = 20_000,
  ): Promise<void> {
    if (!this.config.enabled) return;
    const first = await this.redis.set(
      `jazla:welcome-push:${userId}`,
      '1',
      'NX',
    );
    if (first !== 'OK') return;
    for (const [index, message] of WELCOME_MESSAGES.entries()) {
      if (index > 0) await new Promise((r) => setTimeout(r, gapMs));
      const [result] = await this.push.send(
        {
          notificationId: `welcome-${userId}-${index}`,
          destinations: [token],
          ...message,
        },
        AbortSignal.timeout(SEND_TIMEOUT_MS),
      );
      if (!result?.accepted) {
        this.logger.warn(
          { reason: result?.reason },
          'welcome push not accepted',
        );
        return;
      }
    }
  }
}
