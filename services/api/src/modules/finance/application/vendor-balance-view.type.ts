import type { LocalizedText } from '@common/i18n/localized-text.type';
import type { VendorBalanceStatus } from '../domain/vendor-balance-status.type';
import type { VendorBalance } from '../domain/vendor-balance.type';

/** A store's account in the admin balances list, with its name and where it stands. */
export type VendorBalanceView = VendorBalance &
  Readonly<{ vendorName: LocalizedText; status: VendorBalanceStatus }>;
