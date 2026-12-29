import { Inject, Injectable } from '@nestjs/common';
import { OutboxWriter } from '@infra/database/outbox-writer';
import type { VisitEarningPayload } from '@modules/finance';
import type { VisitEarnings } from '../domain/ports/visit-earnings.port';
import type { VisitEarning } from '../domain/visit-earning.type';

/** finance's FINANCE_TOPICS.visitEarnings; a literal, so visits doesn't load finance's module graph. */
export const VISIT_EARNINGS_TOPIC = 'finance.visit-earnings';

/**
 * `VisitEarnings` on the finance outbox, payload `{referenceType, referenceId, vendorId,
 * grossHalalas, reference}` (finance's VisitEarningPayload), keyed once per cause.
 * Written whatever the `visits` flag: it is money already taken.
 */
@Injectable()
export class OutboxVisitEarnings implements VisitEarnings {
  constructor(
    @Inject(OutboxWriter) private readonly outbox: Pick<OutboxWriter, 'write'>,
  ) {}

  earned(entry: VisitEarning): Promise<void> {
    return this.outbox.write(
      `visit-earning:${entry.referenceType}:${entry.referenceId}`,
      VISIT_EARNINGS_TOPIC,
      {
        referenceType: entry.referenceType,
        referenceId: entry.referenceId,
        vendorId: entry.vendorId,
        grossHalalas: String(entry.grossHalalas),
        reference: entry.reference,
      } satisfies VisitEarningPayload,
    );
  }
}
