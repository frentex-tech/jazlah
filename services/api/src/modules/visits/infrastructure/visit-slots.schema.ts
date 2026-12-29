import { z } from 'zod';

/** A jsonb slot list (`vendor_visit_overrides.slots`, each weekday of `visit_settings.default_slots`), read back through this schema (R21). */
export const VISIT_SLOTS_SCHEMA = z.array(
  z.object({
    start: z.string(),
    end: z.string(),
    capacity: z.number().int(),
  }),
);
