import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { CLOCK, type Clock } from '@common/time/clock.port';
import {
  CUSTOMER_LOOKUP,
  type CustomerLookup,
} from '../domain/ports/customer-lookup.port';
import {
  LOYALTY_SETTINGS,
  type LoyaltySettingsRepository,
} from '../domain/ports/loyalty-settings.repository.port';
import {
  POINTS_LEDGER,
  type PointsLedgerRepository,
} from '../domain/ports/points-ledger.repository.port';
import type { PointsView } from './points-view.type';
import { readPoints } from './read-points';

/** A customer's points, for the admin; NOT_FOUND for an unknown customer. */
@Injectable()
export class GetCustomerPointsUseCase {
  constructor(
    @Inject(POINTS_LEDGER) private readonly ledger: PointsLedgerRepository,
    @Inject(LOYALTY_SETTINGS)
    private readonly settings: LoyaltySettingsRepository,
    @Inject(CUSTOMER_LOOKUP) private readonly customers: CustomerLookup,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(userId: string): Promise<PointsView> {
    if (!(await this.customers.exists(userId)))
      throw new AppError(ErrorCode.NOT_FOUND);
    return readPoints(this.ledger, this.settings, userId, this.clock.now());
  }
}
