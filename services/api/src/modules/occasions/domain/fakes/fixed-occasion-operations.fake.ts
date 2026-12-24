import { Money } from '@common/money/money';
import type { OccasionOperations } from '../occasion-operations.type';
import type { OccasionOperationsSource } from '../ports/occasion-operations.port';

/** OccasionOperationsSource from fixed settings (unit tests only): delivery 25 SAR, 3 lead days, no cut-off time, 30 days, cash on delivery for occasions with no cap. */
export class FixedOccasionOperations implements OccasionOperationsSource {
  constructor(
    public operations: OccasionOperations = {
      deliveryFee: Money.of(2_500),
      leadDays: 3,
      cutoffTime: null,
      bookingHorizonDays: 30,
      closedDays: [],
      isPaused: false,
      codForOccasions: true,
      codMax: null,
    },
  ) {}

  current(): Promise<OccasionOperations> {
    return Promise.resolve(this.operations);
  }
}
