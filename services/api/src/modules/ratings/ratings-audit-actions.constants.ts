/** What the ratings module writes to the audit log (`action`, with `entity` `rating`). */
export const RATINGS_AUDIT = {
  hidden: { action: 'ratings.rating.hidden', entity: 'rating' },
  unhidden: { action: 'ratings.rating.unhidden', entity: 'rating' },
} as const;
