import type { VENDOR_BALANCE_STATUSES } from './vendor-balance-statuses.constants';

/** Where a store's balance stands (VENDOR_BALANCE_STATUSES). */
export type VendorBalanceStatus = (typeof VENDOR_BALANCE_STATUSES)[number];
