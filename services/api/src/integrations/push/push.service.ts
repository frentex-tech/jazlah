import { Inject, Injectable } from '@nestjs/common';
import { withTimeout } from '@common/async/with-timeout';
import { NOTIFICATION_PROVIDER, type NotificationProvider } from './push.port';
import type { PushMessage, PushResult } from './push.types';
import { PushError } from './push.errors';
@Injectable()
export class PushService {
  constructor(
    @Inject(NOTIFICATION_PROVIDER)
    private readonly provider: NotificationProvider,
  ) {}
  async send(
    message: PushMessage,
    signal: AbortSignal,
  ): Promise<readonly PushResult[]> {
    const controller = new AbortController();
    const combined = AbortSignal.any([signal, controller.signal]);
    try {
      return await withTimeout(
        this.provider.send(message, combined),
        this.provider.timeoutMsFor?.(message) ?? 10_000,
      );
    } catch (error) {
      if (error instanceof PushError) throw error;
      throw new PushError(true);
    } finally {
      controller.abort();
    }
  }
}
