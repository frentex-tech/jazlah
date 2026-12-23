import type { OccasionOperations } from '../occasion-operations.type';

export const OCCASION_OPERATIONS = Symbol('OCCASION_OPERATIONS');

/** The operations settings (settings module), read on every call. */
export interface OccasionOperationsSource {
  current(): Promise<OccasionOperations>;
}
