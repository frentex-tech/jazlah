import { Inject, Injectable } from '@nestjs/common';
import type { POINTS_BONUS_ACTIONS } from '../domain/points-bonus-actions.constants';
import {
  POINTS_LEDGER,
  type PointsLedgerRepository,
} from '../domain/ports/points-ledger.repository.port';

/** The points of every `action` bonus given since `since`: another module's stats (the stories review header). */
@Injectable()
export class SumBonusPointsUseCase {
  constructor(
    @Inject(POINTS_LEDGER) private readonly ledger: PointsLedgerRepository,
  ) {}

  execute(
    action: (typeof POINTS_BONUS_ACTIONS)[number],
    since: Date,
  ): Promise<number> {
    return this.ledger.bonusPointsSince(action, since);
  }
}
