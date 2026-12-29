import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { VendorVisitConfig } from './vendor-visit-config.type';

/** A vendor as the visit lists show it (visits.md §3.3, §5.4). */
export type VisitVendorProfile = Readonly<{
  config: VendorVisitConfig;
  name: LocalizedText;
  /** Null without a ready logo. */
  logoUrl: string | null;
  /** Null without a ready cover photo. */
  coverImageUrl: string | null;
  /** Null for the platform vendor and vendors without one. */
  city: string | null;
  isPlatform: boolean;
  /** The average store stars, one decimal; null before the first rating and while `ratings` is off. */
  ratingAverage: number | null;
  /** Null before the first rating and while `ratings` is off. */
  ratingCount: number | null;
  createdAt: Date;
}>;
