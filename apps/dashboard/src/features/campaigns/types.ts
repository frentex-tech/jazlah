// Admin push campaigns (NOT-DSH-1), as the generated client types them (#561). Type-only and pure: the unit tests run under plain node.
import type { Schemas } from '../../api/client.ts';

export const CAMPAIGN_STATUSES = ['draft', 'scheduled', 'sending', 'sent', 'cancelled'] as const satisfies readonly Campaign['status'][];
export type CampaignStatus = (typeof CAMPAIGN_STATUSES)[number];
export const SEGMENT_KINDS = ['all', 'ordered_within_days', 'never_ordered', 'loyalty_tier', 'city'] as const satisfies readonly Segment['kind'][];
export type SegmentKind = (typeof SEGMENT_KINDS)[number];
export const TIERS = ['silver', 'gold', 'platinum'] as const;
export type Tier = (typeof TIERS)[number];
export const LINK_KINDS = ['product', 'category'] as const;

/** What is sent: the extra field only with its kind. */
export type Segment = Schemas['CampaignSegmentDto'];
export type CampaignInput = Schemas['CreateCampaignDto'];
export type Campaign = Schemas['CampaignResponseDto'];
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
