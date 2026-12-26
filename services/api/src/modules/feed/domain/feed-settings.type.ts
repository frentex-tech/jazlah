/** The feed rules (feed.md §6, the `feed_settings` singleton). */
export interface FeedSettings {
  /** Life of a new or renewed listing, in days (7–90). */
  listingDays: number;
  /** The expiring-soon push goes this long before `expiresAt` (6–168, under listingDays × 24). */
  expiringSoonHours: number;
  /** The longest life of a buy request, in days (1–60). */
  buyRequestDays: number;
  /** Active plus paused listings per seller (1–200). */
  maxActiveListings: number;
}
