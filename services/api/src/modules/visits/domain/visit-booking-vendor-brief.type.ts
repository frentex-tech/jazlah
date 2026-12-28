import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { OptionalLocalizedText } from '@common/i18n/optional-localized-text.type';
import type { VisitFarm } from './visit-farm.type';

/** The vendor of a booking as the booking shows it now (visits.md §3.4 `vendor`, `farm`). */
export type VisitBookingVendorBrief = Readonly<{
  id: string;
  name: LocalizedText;
  /** Null without a ready logo. */
  logoUrl: string | null;
  isPlatform: boolean;
  /** The vendor's farm now; null if it was removed. The notes are null when neither side is set (§3.2). */
  farm:
    | (Omit<VisitFarm, 'instructions'> &
        Readonly<{ instructions: OptionalLocalizedText | null }>)
    | null;
  /** The store's contact phone (E.164); the customer sees it only on an active booking (§3.2). */
  contactPhone: string | null;
}>;
