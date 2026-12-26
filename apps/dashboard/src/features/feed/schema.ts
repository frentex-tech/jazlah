import { z } from 'zod';
import { APPLICATION_STATUSES, LISTING_STATUSES, NOTE_MAX, Q_MAX, REJECTION_CODES, REMOVAL_CODES, REPORT_ACTIONS, REPORT_REASONS, REPORT_TABS, REQUEST_STATUSES, SETTINGS, TARGET_TYPES, TYPE, settingsError } from './types';

// The queries and bodies the feed moderation routes accept (moderation.md §5, feed.md §4.7). Route files may export
// only their handlers.
const q = z.string().trim().min(1).max(Q_MAX).optional();
const cursor = z.string().max(200).optional();
const day = z.iso.date().optional();
/** D-3: a free-text city, matched exactly. */
const city = z.string().trim().min(1).max(50).optional();
/** A `true`/`false` query string, passed on as the boolean the generated client takes. */
const bool = z.enum(['true', 'false']).optional().transform((v) => (v === undefined ? undefined : v === 'true'));
/** A comma-separated subset of `values`, passed on as the API takes it. */
const csv = <T extends readonly [string, ...string[]]>(values: T) =>
  z.string().refine((s) => s.split(',').every((v) => (values as readonly string[]).includes(v)), 'status').optional();

export const ApplicationQuerySchema = z.object({ status: z.enum(APPLICATION_STATUSES).optional(), q, cursor });
export const ListingQuerySchema = z.object({
  status: csv(LISTING_STATUSES), group: z.enum(['removed_or_banned']).optional(), typeId: z.uuid().optional(), city,
  q, from: day, to: day, reported: bool, sellerBanned: bool, cursor,
});
export const RequestQuerySchema = z.object({
  status: csv(REQUEST_STATUSES), typeId: z.uuid().optional(), city,
  q, from: day, to: day, reported: bool, ownerBanned: bool, cursor,
});
export const ReportQuerySchema = z.object({
  status: z.enum(REPORT_TABS).optional(), targetType: z.enum(TARGET_TYPES).optional(), reason: z.enum(REPORT_REASONS).optional(),
  city, q, from: day, to: day, cursor,
});
export const BannedQuerySchema = z.object({ q, cursor });
export const CursorQuerySchema = z.object({ cursor });

const note = z.string().trim().max(NOTE_MAX).nullable().optional().transform((n) => n || null);
/** §3.5: a code and a note; the note is required with `other`. */
const decision = <T extends readonly [string, ...string[]]>(codes: T) =>
  z.object({ reasonCode: z.enum(codes), note }).refine((b) => b.reasonCode !== 'other' || !!b.note, { path: ['note'], message: 'required' });
export const RejectSchema = decision(REJECTION_CODES);
export const RemoveSchema = decision(REMOVAL_CODES);
/** §5.4: reasonCode only with remove_content; note required for ban and for remove_content with `other`. */
export const ReportActionSchema = z
  .object({ action: z.enum(REPORT_ACTIONS), reasonCode: z.enum(REMOVAL_CODES).optional(), note })
  .refine((b) => (b.action === 'remove_content') === !!b.reasonCode, { path: ['reasonCode'], message: 'reasonCode' })
  .refine((b) => !(b.action === 'ban' || (b.action === 'remove_content' && b.reasonCode === 'other')) || !!b.note, { path: ['note'], message: 'required' });
export const BanSchema = z.object({ reason: z.string().trim().min(1).max(NOTE_MAX) });

const typeName = z.string().trim().min(TYPE.name[0]).max(TYPE.name[1]);
const names = z.object({ ar: typeName, en: typeName });
const sortOrder = z.int().min(TYPE.sortOrder[0]).max(TYPE.sortOrder[1]);
export const NewTypeSchema = z.object({ code: z.string().regex(TYPE.code), name: names, sortOrder });
export const TypePatchSchema = z.object({ name: names.optional(), sortOrder: sortOrder.optional(), isHidden: z.boolean().optional() });

const int = (k: keyof typeof SETTINGS) => z.int().min(SETTINGS[k][0]).max(SETTINGS[k][1]);
export const SettingsSchema = z
  .object({ listingDays: int('listingDays'), expiringSoonHours: int('expiringSoonHours'), buyRequestDays: int('buyRequestDays'), maxActiveListings: int('maxActiveListings') })
  .refine((s) => !settingsError(s), { path: ['expiringSoonHours'], message: 'expiringSoonHours' });

export type ApplicationQuery = z.output<typeof ApplicationQuerySchema>;
export type ListingQuery = z.output<typeof ListingQuerySchema>;
export type RequestQuery = z.output<typeof RequestQuerySchema>;
export type ReportQuery = z.output<typeof ReportQuerySchema>;
export type BannedQuery = z.output<typeof BannedQuerySchema>;
