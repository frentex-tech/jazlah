import { randomUUID } from 'node:crypto';
import { Logger } from '@nestjs/common';
import type { NotificationProvider } from '../push.port';
import type { PushMessage, PushResult } from '../push.types';
/** Development/staging only. Logs counts, never tokens or content. */
export class LogPushProvider implements NotificationProvider {
  readonly name = 'log';
  private readonly logger = new Logger(LogPushProvider.name);
  send(message: PushMessage): Promise<readonly PushResult[]> {
    this.logger.log(
      {
        notificationId: message.notificationId,
        destinations: message.destinations.length,
      },
      'Push accepted by log provider; no device delivery',
    );
    return Promise.resolve(
      message.destinations.map((destination) => ({
        destination,
        accepted: true,
        messageId: `log-${randomUUID()}`,
      })),
    );
  }
}
