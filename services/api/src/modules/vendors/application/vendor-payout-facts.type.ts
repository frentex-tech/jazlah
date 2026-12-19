import type { LocalizedText } from '@common/i18n/localized-text.type';

/** What finance reads of a vendor: its name, standing, commission and masked bank details. */
export type VendorPayoutFacts = Readonly<{
  id: string;
  name: LocalizedText;
  suspended: boolean;
  isPlatform: boolean;
  commissionBasisPoints: number;
  /** Null without bank details (the platform vendor). */
  ibanLast4: string | null;
  accountHolderName: string | null;
}>;
