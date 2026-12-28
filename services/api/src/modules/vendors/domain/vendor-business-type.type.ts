import type { VENDOR_BUSINESS_TYPES } from './vendor-business-types.constants';

/** What kind of business an application is for. */
export type VendorBusinessType = (typeof VENDOR_BUSINESS_TYPES)[number];
