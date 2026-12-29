export const ANIMAL_DEPOSIT_DEADLINES = Symbol('ANIMAL_DEPOSIT_DEADLINES');

/** The deposit pay window's reads and its one atomic mark (the `visits-animal-deposit-expiry` job, animals.md §7). */
export interface AnimalDepositDeadlines {
  /** Up to `limit` ids of `reserved` animals with `depositDueAt <= now`, oldest due first. */
  dueForExpiry(now: Date, limit: number): Promise<readonly string[]>;
  /** Up to `limit` ids of `reserved` animals not yet warned, due after `from` and at or before `until`. */
  dueSoon(from: Date, until: Date, limit: number): Promise<readonly string[]>;
  /** Sets `dueSoonNotifiedAt` only if still `reserved` and unset (a conditional update); whether this call set it. */
  claimDueSoon(animalId: string, now: Date): Promise<boolean>;
}
