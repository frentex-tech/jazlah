import type { LocalizedText } from '@common/i18n/localized-text.type';

/** What finance reads of a store. */
export type FinanceVendor = Readonly<{
  id: string;
  name: LocalizedText;
  suspended: boolean;
  isPlatform: boolean;
  commissionBasisPoints: number;
  /** Null until the store gave bank details (the platform vendor has none). */
  ibanLast4: string | null;
  accountHolderName: string | null;
}>;
