import { z } from 'zod';
import { FARM, FEE, SETTINGS, slotsError } from './types';
import type { Slot, VendorVisitsBody, VisitSettings } from './types';

// The bodies and the query the visits settings routes accept (visits.md §5.4, ranges §8, slot rules §3.6). Route files
// may export only their handlers.
const slots = z.array(z.object({ start: z.string(), end: z.string(), capacity: z.number() }) satisfies z.ZodType<Slot>)
  .refine((s) => !slotsError(s), 'slots')
  .refine((s) => s.every((x, i) => i === 0 || s[i - 1]!.start < x.start), 'order'); // §3.6: in time order
const int = (k: keyof typeof SETTINGS) => z.int().min(SETTINGS[k][0]).max(SETTINGS[k][1]);
export const VisitSettingsSchema = z.object({
  defaultSlots: z.object({ sun: slots, mon: slots, tue: slots, wed: slots, thu: slots, fri: slots, sat: slots }),
  maxVisitorsPerBooking: int('maxVisitorsPerBooking'),
  bookingHorizonDays: int('bookingHorizonDays'),
  minLeadMinutes: int('minLeadMinutes'),
  depositPayHours: int('depositPayHours'),
}) satisfies z.ZodType<VisitSettings>;

export const VisitVendorQuerySchema = z.object({
  visitsEnabled: z.enum(['true', 'false']).transform((v) => v === 'true').optional(),
  cursor: z.string().max(200).optional(),
});
export type VisitVendorQuery = z.output<typeof VisitVendorQuerySchema>;

export const VendorVisitsSchema = z.object({
  visitsEnabled: z.boolean(),
  visitFeeHalalas: z.int().min(0).max(FEE.max).optional(),
  feeCreditAvailable: z.boolean().optional(),
  farm: z.object({
    latitude: z.number().min(FARM.latitude[0]).max(FARM.latitude[1]),
    longitude: z.number().min(FARM.longitude[0]).max(FARM.longitude[1]),
    address: z.string().trim().min(FARM.address[0]).max(FARM.address[1]).nullable(),
    instructions: z.object({ ar: z.string().trim().min(1).max(FARM.instructions).nullable(), en: z.string().trim().min(1).max(FARM.instructions).nullable() }).nullable().optional(),
  }).nullable().optional(),
}) satisfies z.ZodType<VendorVisitsBody>;
