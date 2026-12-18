import type { CharityBonusPoints } from '../ports/charity-bonus-points.port';

/** CharityBonusPoints that records each award (unit tests only). */
export class RecordedCharityBonusPoints implements CharityBonusPoints {
  awarded: { userId: string; contributionId: string }[] = [];

  award(userId: string, contributionId: string): Promise<void> {
    this.awarded.push({ userId, contributionId });
    return Promise.resolve();
  }
}
