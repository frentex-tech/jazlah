export const CHARITY_BONUS_POINTS = Symbol('CHARITY_BONUS_POINTS');

/** The loyalty bonus for a paid contribution: once per contribution, nothing while loyalty is off. */
export interface CharityBonusPoints {
  award(userId: string, contributionId: string): Promise<void>;
}
