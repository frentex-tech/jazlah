import { Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import { OperationsSettingsService } from '@modules/settings';
import type { OccasionOperations } from '../domain/occasion-operations.type';
import type { OccasionOperationsSource } from '../domain/ports/occasion-operations.port';

/** `OccasionOperationsSource` on the operations settings, read on every call. */
@Injectable()
export class OperationsSettingsOccasionOperations implements OccasionOperationsSource {
  constructor(private readonly settings: OperationsSettingsService) {}

  async current(): Promise<OccasionOperations> {
    const saved = await this.settings.current();
    return {
      deliveryFee: Money.of(saved.deliveryFeeHalalas),
      leadDays: saved.cutoffs.occasion.leadDays,
      cutoffTime: saved.cutoffs.occasion.time,
      bookingHorizonDays: saved.bookingHorizonDays,
      closedDays: saved.closedDays.map(({ date, scope }) => ({ date, scope })),
      isPaused: saved.paused.isPaused,
      codForOccasions:
        saved.cod.enabled && saved.cod.allowedOrderTypes.includes('occasion'),
      codMax:
        saved.cod.maxOrderHalalas === null
          ? null
          : Money.of(saved.cod.maxOrderHalalas),
    };
  }
}
