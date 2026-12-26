import type { FeedLocation } from './feed-location.type';
import type { FeedUnit } from './feed-unit.type';

/** What the requester writes on a buy request (feed.md §4.5, the POST body). */
export interface FeedBuyRequestFields {
  typeId: string;
  quantity: number;
  unit: FeedUnit;
  unitWeightKg: number | null;
  budgetHalalasPerUnit: number | null;
  city: string;
  location: FeedLocation | null;
  /** A Riyadh day, `yyyy-MM-dd`. */
  neededBy: string | null;
  notes: string | null;
}
