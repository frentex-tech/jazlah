/** A demo pickup story of the seed: approved, with no order (the seed places none). */
export type SeedStory = Readonly<{
  /** Stable name of the story and its file (seedId). */
  key: string;
  /** The seed vendor's key (`platform` or a partner's). */
  vendor: string;
  /** The design photo in assets/, without `.jpg`. */
  photo: string;
  /** The first name the feed shows (the design's). */
  authorName: string;
  caption: string;
}>;
