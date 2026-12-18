import { Injectable } from '@nestjs/common';
import { AwardBonusPointsUseCase } from '@modules/loyalty';
import type { CharityBonusPoints } from '../domain/ports/charity-bonus-points.port';

/** `CharityBonusPoints` on the loyalty module's bonus (`charity_contribution`). */
@Injectable()
export class LoyaltyCharityBonusPoints implements CharityBonusPoints {
  constructor(private readonly bonus: AwardBonusPointsUseCase) {}

  award(userId: string, contributionId: string): Promise<void> {
    return this.bonus.execute(userId, 'charity_contribution', contributionId);
  }
}
