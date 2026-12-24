import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { OccasionType } from '../occasion-type.type';

export const OCCASION_TYPES = Symbol('OCCASION_TYPES');

/** The occasion kinds (`occasion_types`), seeded by the migration. */
export interface OccasionTypeRepository {
  /** Every type, in `sortOrder`. */
  list(): Promise<readonly OccasionType[]>;
  find(id: string): Promise<OccasionType | null>;
  /** The type name of the request each of `orderIds` was placed from, by order id; orders of no request are left out. */
  namesOfOrders(
    orderIds: readonly string[],
  ): Promise<ReadonlyMap<string, LocalizedText>>;
}
