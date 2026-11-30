import type { LocalizedText } from '@common/i18n/localized-text.type';

/** A vendor as a card shows it: its name and logo file (VendorDirectory.cardsOf). */
export type VendorCard = Readonly<{
  name: LocalizedText;
  /** Null until the vendor sets a logo. */
  logoMediaId: string | null;
}>;
