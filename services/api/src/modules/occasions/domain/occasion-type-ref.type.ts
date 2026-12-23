import type { OccasionType } from './occasion-type.type';

/** The type as a request shows it. */
export type OccasionTypeRef = Pick<OccasionType, 'id' | 'code' | 'name'>;
