import { z } from 'zod';

const localized = z.object({ ar: z.string(), en: z.string() });
const named = z.object({ id: z.string(), name: localized });

/**
 * `occasion_request_lines.snapshot`, read back through this schema (R21): a row that
 * does not match is a bug, INTERNAL_ERROR.
 */
export const OCCASION_LINE_NAMES_SCHEMA = z.object({
  name: localized,
  imageUrl: z.string().nullable(),
  size: z.object({
    id: z.string(),
    approxWeightGrams: z.number().int().positive(),
    tag: localized.nullable(),
  }),
  cutting: named.nullable(),
  exclusions: z.array(named),
  cookDish: named.nullable(),
  reservedAnimalId: z.string().optional(),
});
