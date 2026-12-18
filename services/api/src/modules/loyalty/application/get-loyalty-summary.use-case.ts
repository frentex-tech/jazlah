import { Inject, Injectable } from '@nestjs/common';
import { Money } from '@common/money/money';
import {
  LOYALTY_SETTINGS,
  type LoyaltySettingsRepository,
} from '../domain/ports/loyalty-settings.repository.port';
import {
  POINTS_LEDGER,
  type PointsLedgerRepository,
} from '../domain/ports/points-ledger.repository.port';
import type { LoyaltySummaryView } from './loyalty-summary-view.type';

/** The programme at a glance, for the admin, with the outstanding points valued at today's rate. */
@Injectable()
export class GetLoyaltySummaryUseCase {
  constructor(
    @Inject(POINTS_LEDGER) private readonly ledger: PointsLedgerRepository,
    @Inject(LOYALTY_SETTINGS)
    private readonly settings: LoyaltySettingsRepository,
  ) {}

  async execute(): Promise<LoyaltySummaryView> {
    const [summary, { halalasPerPoint }] = await Promise.all([
      this.ledger.summary(),
      this.settings.get(),
    ]);
    return {
      ...summary,
      outstandingValueHalalas: Money.of(halalasPerPoint).multiply(
        summary.outstandingPoints,
      ).halalas,
    };
  }
}
