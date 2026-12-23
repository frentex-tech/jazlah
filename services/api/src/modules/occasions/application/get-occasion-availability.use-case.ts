import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import { computeOccasionDays } from '../domain/compute-occasion-days';
import {
  OCCASION_ADDRESSES,
  type OccasionAddresses,
} from '../domain/ports/occasion-addresses.port';
import {
  OCCASION_DAY_BOOKINGS,
  type OccasionDayBookings,
} from '../domain/ports/occasion-day-bookings.port';
import {
  OCCASION_OPERATIONS,
  type OccasionOperationsSource,
} from '../domain/ports/occasion-operations.port';
import {
  OCCASION_PICKUP_POINTS,
  type OccasionPickupPoints,
} from '../domain/ports/occasion-pickup-points.port';
import {
  OCCASION_SETTINGS,
  type OccasionSettingsRepository,
} from '../domain/ports/occasion-settings.repository.port';
import type { OccasionAvailabilityQuery } from './occasion-availability-query.type';
import type { OccasionAvailabilityView } from './occasion-availability-view.type';
import { readOccasionDayRules } from './read-occasion-day-rules';

/**
 * The event days a request can choose now (contract §5.1, `computeOccasionDays`), the
 * arrival windows and, for pickup, the pickup point. Delivery: NOT_FOUND for another
 * customer's address; outside every zone `covered` is false and there are no days.
 */
@Injectable()
export class GetOccasionAvailabilityUseCase {
  constructor(
    @Inject(OCCASION_SETTINGS)
    private readonly settings: Pick<OccasionSettingsRepository, 'get'>,
    @Inject(OCCASION_OPERATIONS)
    private readonly operations: OccasionOperationsSource,
    @Inject(OCCASION_DAY_BOOKINGS)
    private readonly bookings: OccasionDayBookings,
    @Inject(OCCASION_ADDRESSES) private readonly addresses: OccasionAddresses,
    @Inject(OCCASION_PICKUP_POINTS)
    private readonly pickupPoints: OccasionPickupPoints,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(
    query: OccasionAvailabilityQuery,
  ): Promise<OccasionAvailabilityView> {
    const covered = await this.isCovered(query);
    const { rules, settings } = await readOccasionDayRules(
      {
        operations: this.operations,
        settings: this.settings,
        bookings: this.bookings,
      },
      query.fulfilment,
      this.clock.now(),
    );
    const availability = computeOccasionDays(rules);
    return {
      covered,
      availability: covered ? availability : { ...availability, days: [] },
      arrivalWindows: settings.arrivalWindows,
      pickupPoint:
        query.fulfilment === 'pickup'
          ? await this.pickupPoints.pickupPoint()
          : null,
    };
  }

  private async isCovered(query: OccasionAvailabilityQuery): Promise<boolean> {
    if (query.fulfilment === 'pickup') return true;
    if (query.addressId === null) {
      throw new AppError(ErrorCode.VALIDATION_FAILED, {
        details: [{ field: 'addressId', constraints: ['isUuid'] }],
      });
    }
    const { isCovered } = await this.addresses.addressOf(
      query.userId,
      query.addressId,
    );
    return isCovered;
  }
}
