import { Inject, Injectable } from '@nestjs/common';
import { OutboxWriter } from '@infra/database/outbox-writer';
import { formatOccasionNumber } from '../domain/format-occasion-number';
import type { OccasionRequest } from '../domain/occasion-request.type';
import type { OccasionNotices } from '../domain/ports/occasion-notices.port';

const TOPIC = 'notifications.transactional';

/**
 * `OccasionNotices` on the notifications outbox (`notifications.transactional`, payload
 * `{userId, occasionRequestId, kind, number}` plus the template's values). Keys: a quote
 * by its `quotedAt` (a request can be quoted again), a rejection once per request, an
 * expiry by its `quoteExpiresAt` (a re-quoted request can expire twice).
 */
@Injectable()
export class OutboxOccasionNotices implements OccasionNotices {
  constructor(
    @Inject(OutboxWriter)
    private readonly outbox: Pick<OutboxWriter, 'write'>,
  ) {}

  quoted(request: OccasionRequest): Promise<void> {
    return this.outbox.write(
      `occasion-quoted:${request.id}:${request.quotedAt?.toISOString() ?? ''}`,
      TOPIC,
      {
        ...this.base(request, 'occasion_quoted'),
        ...(request.quoteExpiresAt === null
          ? {}
          : { expiresAt: request.quoteExpiresAt.toISOString() }),
      },
    );
  }

  rejected(request: OccasionRequest, reason: string): Promise<void> {
    return this.outbox.write(`occasion-rejected:${request.id}`, TOPIC, {
      ...this.base(request, 'occasion_rejected'),
      reason,
    });
  }

  expired(request: OccasionRequest): Promise<void> {
    return this.outbox.write(
      `occasion-expired:${request.id}:${request.quoteExpiresAt?.toISOString() ?? ''}`,
      TOPIC,
      this.base(request, 'occasion_expired'),
    );
  }

  private base(
    request: OccasionRequest,
    kind: string,
  ): Readonly<Record<string, string>> {
    return {
      userId: request.userId,
      occasionRequestId: request.id,
      kind,
      number: formatOccasionNumber(request.number),
    };
  }
}
