import type { NewOccasionRequestEvent } from './new-occasion-request-event.type';
import type { NewOccasionRequestLine } from './new-occasion-request-line.type';
import type { OccasionRequest } from './occasion-request.type';

/** A decided request to store (`openOccasionRequest`), with its lines and first timeline rows; the number is given by the database. */
export type NewOccasionRequest = Omit<
  OccasionRequest,
  'id' | 'number' | 'type' | 'lines' | 'events' | 'updatedAt'
> &
  Readonly<{
    typeId: string;
    lines: readonly NewOccasionRequestLine[];
    events: readonly NewOccasionRequestEvent[];
  }>;
