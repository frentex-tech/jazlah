import type { LocalizedText } from '@common/i18n/localized-text.type';

/** What an applicant email is rendered from (vendor-emails.md §5). */
export type VendorApplicationEmail = Readonly<
  {
    /** As shown: `V-1042`. */
    number: string;
    businessName: LocalizedText;
    /** DASHBOARD_PUBLIC_BASE_URL: an https origin, no trailing slash. */
    dashboardBaseUrl: string;
  } & (
    | { kind: 'received' }
    | { kind: 'approved'; commissionBasisPoints: number }
    | { kind: 'rejected'; note: string }
  )
>;
