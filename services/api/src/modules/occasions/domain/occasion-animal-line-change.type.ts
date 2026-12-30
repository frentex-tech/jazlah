import type { NewOccasionRequestLine } from './new-occasion-request-line.type';

/** How a request's lines follow its linked animal before a quote (`occasionAnimalLineChange`). */
export type OccasionAnimalLineChange = Readonly<{
  /** Lines of an animal no longer linked, to delete. */
  removeLineIds: readonly string[];
  /** The linked animal's line, to add last; null when it is there or there is no animal. */
  add: NewOccasionRequestLine | null;
}>;
