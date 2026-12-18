import type { CharityCustomerNames } from '../ports/charity-customer-names.port';

/** CharityCustomerNames from a fixed map (unit tests only). */
export class FixedCharityCustomerNames implements CharityCustomerNames {
  constructor(private readonly names: Record<string, string | null> = {}) {}

  namesOf(
    userIds: readonly string[],
  ): Promise<ReadonlyMap<string, string | null>> {
    return Promise.resolve(
      new Map(userIds.map((id) => [id, this.names[id] ?? null])),
    );
  }
}
