import type { FeedUnit } from './feed-unit.type';

/** What the seller writes on a listing (feed.md §4.4): the POST body, and what a PATCH may change. */
export interface FeedListingFields {
  typeId: string;
  title: string;
  description: string | null;
  quantity: number;
  minOrderQuantity: number | null;
  unit: FeedUnit;
  /** D-2: only for bale and bag; null for ton and kg. */
  unitWeightKg: number | null;
  priceHalalasPerUnit: number;
  city: string;
  latitude: number;
  longitude: number;
  /** 1–5 `feed.listing-image` files in the seller's order; the first is the cover. */
  imageMediaIds: string[];
  deliveryAvailable: boolean;
  /** Only with `deliveryAvailable`. */
  deliveryNotes: string | null;
}
