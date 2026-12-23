import type { LocalizedText } from '@common/i18n/localized-text.type';

/** Where a pickup request is collected: the platform vendor's pickup point. */
export type OccasionPickupPoint = Readonly<{
  name: LocalizedText;
  /** The store's city (the same text in both languages); null when it has none. */
  city: LocalizedText | null;
  /** Null when the store has no address text. */
  address: LocalizedText | null;
  /** Null when the store has no map point (with `longitude`). */
  latitude: number | null;
  longitude: number | null;
}>;
