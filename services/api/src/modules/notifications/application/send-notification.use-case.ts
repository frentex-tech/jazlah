import { randomInt } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import { SmsError, SmsNotSentError, SmsService } from '@integrations/sms';
import { PushError, PushService } from '@integrations/push';
import {
  NOTIFICATION_DELIVERIES,
  type NotificationDeliveryRepository,
} from '../domain/ports/notification-delivery.repository.port';
import { deliveryRetryAt } from '../domain/delivery-retry-at';
@Injectable()
export class SendNotificationUseCase {
  private readonly logger = new Logger(SendNotificationUseCase.name);

  constructor(
    @Inject(NOTIFICATION_DELIVERIES)
    private readonly deliveries: NotificationDeliveryRepository,
    private readonly push: PushService,
    private readonly sms: SmsService,
  ) {}
  async execute(id: string, signal: AbortSignal): Promise<void> {
    const attempt = await this.deliveries.claim(id);
    if (attempt === null) return;
    let reason: string | null = null;
    let retryable = false;
    let retryAfterAt = 0;
    let messageId: string | null = null;
    try {
      if (signal.aborted) {
        reason = 'shutdown';
        retryable = true;
      } else if (attempt.channel === 'sms') {
        messageId = (
          await this.sms.send({
            to: attempt.destination,
            text: `${attempt.title}: ${attempt.body}`,
          })
        ).messageId;
      } else {
        const results = await this.push.send(
          {
            notificationId: attempt.notificationId,
            destinations: [attempt.destination],
            title: attempt.title,
            body: attempt.body,
            data: {
              route: 'order',
              id: attempt.orderId,
            },
          },
          signal,
        );
        const result = results.find(
          ({ destination }) => destination === attempt.destination,
        );
        if (
          results.some(({ destination }) => destination !== attempt.destination)
        ) {
          this.logger.warn({ deliveryId: id }, 'Ignored unmatched push result');
        }
        if (result?.accepted) {
          messageId = result.messageId;
        } else {
          reason = result?.reason ?? 'unavailable';
          retryable =
            reason === 'misconfigured' ? false : (result?.retryable ?? true);
          if (result && 'retryAfterAt' in result)
            retryAfterAt = result.retryAfterAt ?? 0;
          if (reason === 'invalid-destination')
            await this.deliveries.removeInvalidDestination(attempt);
        }
      }
    } catch (error) {
      if (
        error instanceof SmsError ||
        error instanceof SmsNotSentError ||
        error instanceof PushError
      ) {
        retryable = error.retryable;
        reason =
          error instanceof SmsError
            ? error.reason
            : error instanceof SmsNotSentError
              ? (error.failures.at(-1)?.error.reason ?? 'provider-failed')
              : 'provider-failed';
      } else {
        retryable = true;
        reason = 'unavailable';
      }
    }
    const backoff = deliveryRetryAt(
      new Date(),
      attempt.attempts,
      randomInt(0, 1001) / 1000,
    );
    await this.deliveries.finish(attempt, {
      status:
        messageId !== null
          ? 'sent'
          : retryable && attempt.attempts < 5
            ? 'pending'
            : 'failed',
      reason,
      messageId,
      nextAttemptAt: new Date(Math.max(backoff.getTime(), retryAfterAt)),
    });
  }
}
