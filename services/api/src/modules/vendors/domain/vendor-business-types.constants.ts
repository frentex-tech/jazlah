/**
 * What kind of business applies (vendor-emails.md §3); check constraint
 * `vendor_applications_business_type_check` repeats them.
 */
export const VENDOR_BUSINESS_TYPES = [
  'butcher',
  'slaughterhouse',
  'farm',
] as const;
