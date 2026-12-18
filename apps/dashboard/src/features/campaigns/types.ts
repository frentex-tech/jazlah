// Admin push campaigns (NOT-DSH-1), as JAZ-API-2's contract shapes them. Type-only and pure: the unit tests run under plain node.
// shortcut: written by hand from the agreed contract until JAZ-API-2's PR merges; then alias the generated Schemas['Campaign*'].

export const CAMPAIGN_STATUSES = ['draft', 'scheduled', 'sending', 'sent', 'cancelled'] as const;
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];
export const SEGMENT_KINDS = ['all', 'ordered_within_days', 'never_ordered', 'loyalty_tier', 'city'] as const;
export type SegmentKind = (typeof SEGMENT_KINDS)[number];
export const TIERS = ['silver', 'gold', 'platinum'] as const;
export type Tier = (typeof TIERS)[number];
export const LINK_KINDS = ['product', 'category'] as const;

/** What is sent: the extra field only with its kind. */
export type Segment = { kind: SegmentKind; days?: number; tier?: Tier; city?: string };
export type CampaignLink = { kind: (typeof LINK_KINDS)[number]; id: string };
export type CampaignInput = { titleAr: string; titleEn: string; bodyAr: string; bodyEn: string; segment: Segment; link: CampaignLink | null };
export type Campaign = Omit<CampaignInput, 'segment'> & {
  id: string;
  segment: { kind: SegmentKind; days: number | null; tier: Tier | null; city: string | null };
  status: CampaignStatus;
  scheduledAt: string | null;
  sentAt: string | null;
  stats: { targeted: number; sent: number; failed: number; readCount: number };
  createdAt: string;
};
export type Page<T> = { items: T[]; nextCursor: string | null };

export const TITLE_MAX = 60;
export const BODY_MAX = 200;

/** Whether an instant falls in the quiet hours (23:00–09:00 Riyadh), when the API holds a send until 09:00. */
export function inQuietHours(iso: string): boolean {
  const h = (new Date(iso).getUTCHours() + 3) % 24;
  return h >= 23 || h < 9;
}

/** The instant the API sends at: a quiet-hours time moves to the next 09:00 Riyadh. */
export function sendTimeOf(iso: string): string {
  if (!inQuietHours(iso)) return iso;
  const riyadh = new Date(Date.parse(iso) + 3 * 3_600_000);
  if (riyadh.getUTCHours() >= 23) riyadh.setUTCDate(riyadh.getUTCDate() + 1);
  riyadh.setUTCHours(9, 0, 0, 0);
  return new Date(riyadh.getTime() - 3 * 3_600_000).toISOString();
}
