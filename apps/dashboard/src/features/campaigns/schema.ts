// The campaign rules of JAZ-API-2's contract, checked on the page, at our routes and by the mock. Error paths are the API's
// field paths, so client and API errors land on the same field. Relative imports: the unit test runs under plain node.
import { z } from 'zod';
import { instantOf, localOf } from '../coupons/schema.ts';
import { BODY_MAX, LINK_KINDS, TIERS, TITLE_MAX, type Campaign, type CampaignInput, type Segment, type SegmentKind, type Tier } from './types.ts';

export const SegmentSchema = z.discriminatedUnion('kind', [
  z.object({ kind: z.literal('all') }),
  z.object({ kind: z.literal('never_ordered') }),
  z.object({ kind: z.literal('ordered_within_days'), days: z.number().int().min(1).max(365) }),
  z.object({ kind: z.literal('loyalty_tier'), tier: z.enum(TIERS) }),
  z.object({ kind: z.literal('city'), city: z.string().trim().min(2).max(60) }),
]) satisfies z.ZodType<Segment, unknown>;
const title = z.string().trim().min(1).max(TITLE_MAX);
const body = z.string().trim().min(1).max(BODY_MAX);
const LinkSchema = z.object({ kind: z.enum(LINK_KINDS), id: z.uuid() }).nullable();

export const CampaignSchema = z.object({ titleAr: title, titleEn: title, bodyAr: body, bodyEn: body, segment: SegmentSchema, link: LinkSchema }) satisfies z.ZodType<CampaignInput, unknown>;
export const CampaignPatchSchema = CampaignSchema.partial();
export const SendSchema = z.object({ scheduledAt: z.iso.datetime({ offset: true }).optional() });
export const PreviewSchema = z.object({ segment: SegmentSchema });
export const CampaignQuerySchema = z.object({ cursor: z.string().max(200).optional(), limit: z.coerce.number().int().min(1).max(50).optional() });

/** What the form edits: numbers as typed, the schedule as Riyadh `datetime-local` text ('' = send now). */
export type Draft = Omit<CampaignInput, 'segment' | 'link'> & {
  segment: { kind: SegmentKind; days: string; tier: string; city: string };
  link: { kind: '' | CampaignLink['kind']; id: string };
  scheduledAt: string;
};
type CampaignLink = NonNullable<CampaignInput['link']>;

export const emptyDraft = (): Draft => ({ titleAr: '', titleEn: '', bodyAr: '', bodyEn: '', segment: { kind: 'all', days: '30', tier: 'gold', city: '' }, link: { kind: '', id: '' }, scheduledAt: '' });

export const toDraft = (c: Campaign): Draft => ({
  titleAr: c.titleAr, titleEn: c.titleEn, bodyAr: c.bodyAr, bodyEn: c.bodyEn,
  segment: { kind: c.segment.kind, days: String(c.segment.days ?? 30), tier: c.segment.tier ?? 'gold', city: c.segment.city ?? '' },
  link: c.link ?? { kind: '', id: '' },
  scheduledAt: c.scheduledAt ? localOf(c.scheduledAt) : '',
});

const latin = (s: string) => s.trim().replace(/[٠-٩]/g, (d) => String('٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
/** The draft's segment as sent: only its kind's field (a number not typed as one is NaN, refused by the schema). */
export function segmentOf(s: Draft['segment']): Segment {
  switch (s.kind) {
    case 'ordered_within_days': return { kind: s.kind, days: /^\d{1,4}$/.test(latin(s.days)) ? Number(latin(s.days)) : NaN };
    case 'loyalty_tier': return { kind: s.kind, tier: s.tier as Tier };
    case 'city': return { kind: s.kind, city: s.city.trim() };
    default: return { kind: s.kind };
  }
}
export const fromDraft = (d: Draft): CampaignInput => ({
  titleAr: d.titleAr.trim(), titleEn: d.titleEn.trim(), bodyAr: d.bodyAr.trim(), bodyEn: d.bodyEn.trim(),
  segment: segmentOf(d.segment),
  link: d.link.kind ? { kind: d.link.kind, id: d.link.id } : null, // a kind without its item is refused on `link.id`
});
/** The send body: a schedule in Riyadh time as an instant, or nothing (send now). */
export const sendBodyOf = (d: Draft) => (d.scheduledAt ? { scheduledAt: instantOf(d.scheduledAt) } : {});

/** Field path → constraint name (as the API's VALIDATION_FAILED details). */
export type FieldErrors = Record<string, string>;
export const zodErrors = (e: z.ZodError): FieldErrors => Object.fromEntries(e.issues.map((i) => [i.path.join('.'), i.code]).reverse());
