import { z } from 'zod';

/**
 * `occasion_requests.address_snapshot`, read back through this schema (R21): a row that
 * does not match is a bug, INTERNAL_ERROR.
 */
export const OCCASION_ADDRESS_SNAPSHOT_SCHEMA = z.object({
  label: z.string(),
  city: z.string().nullable(),
  district: z.string().nullable(),
  text: z.string(),
  street: z.string().nullable().optional(),
  building: z.string().nullable().optional(),
  latitude: z.number(),
  longitude: z.number(),
});
