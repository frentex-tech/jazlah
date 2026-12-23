import { z } from 'zod';
import { LIMITS, METHODS } from './types';

// The bodies and queries the Adha routes accept, with the contract's ranges (§2.2, §5). Route files may export only their handlers.
const hm = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);
const int = ([min, max]: readonly [number, number]) => z.int().min(min).max(max);
export const SeasonBodySchema = z.object({
  hijriYear: int(LIMITS.hijriYear),
  bookingOpensAt: z.iso.datetime(),
  earlyBookingEndsAt: z.iso.datetime().nullable(),
  lastBookingDate: z.iso.date(),
  eidDate: z.iso.date(),
  cancelUntilHoursBefore: int(LIMITS.cancelUntilHoursBefore).default(48),
  days: z.array(z.object({
    date: z.iso.date(),
    methods: z.enum(METHODS),
    cookingAllowed: z.boolean(),
    allowedCutIds: z.array(z.uuid()).min(1).max(LIMITS.cuts),
    slots: z.array(z.object({ start: hm, end: hm, capacity: int(LIMITS.capacity) })).min(1).max(LIMITS.slots),
  })).max(LIMITS.days),
});
// Vendor ids go to the API as they are (the contract's examples are not uuids).
const vendorId = z.string().trim().min(1).max(100).optional();
export const BoardQuerySchema = z.object({ vendorId });
export const ExportQuerySchema = z.object({ vendorId, lang: z.enum(['ar', 'en']).optional() });
export const DateSchema = z.iso.date();
export type BoardQuery = z.infer<typeof BoardQuerySchema>;
export type ExportQuery = z.infer<typeof ExportQuerySchema>;
