import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { Payout } from '../domain/payout.type';

/** A payout with its store's name and masked IBAN now, and who paid it. */
export type PayoutView = Payout &
  Readonly<{
    vendorName: LocalizedText;
    ibanLast4: string | null;
    paidBy: Readonly<{ id: string; name: string }> | null;
  }>;
