import type { NewOccasionRequestLine } from './new-occasion-request-line.type';

/** One product × size × quantity of a request, in its position. */
export type OccasionRequestLine = NewOccasionRequestLine &
  Readonly<{ id: string; position: number }>;
