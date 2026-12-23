import type { OccasionType } from '../occasion-type.type';

export const OCCASION_TYPES = Symbol('OCCASION_TYPES');

/** The occasion kinds (`occasion_types`), seeded by the migration. */
export interface OccasionTypeRepository {
  /** Every type, in `sortOrder`. */
  list(): Promise<readonly OccasionType[]>;
  find(id: string): Promise<OccasionType | null>;
}
