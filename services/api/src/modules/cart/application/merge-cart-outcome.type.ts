/** What a guest cart merge leaves in the stored outcome of its key, and answers again for the same `mergeId`. */
export type MergeCartOutcome = {
  replacedPreviousCart: boolean;
  skippedCount: number;
};
