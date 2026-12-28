import { z } from 'zod';
import { VISIT_SLOTS_SCHEMA } from './visit-slots.schema';

/** `visit_settings.default_slots`: every weekday's slot list, read back through this schema (R21). */
export const VISIT_WEEK_SLOTS_SCHEMA = z.object({
  sun: VISIT_SLOTS_SCHEMA,
  mon: VISIT_SLOTS_SCHEMA,
  tue: VISIT_SLOTS_SCHEMA,
  wed: VISIT_SLOTS_SCHEMA,
  thu: VISIT_SLOTS_SCHEMA,
  fri: VISIT_SLOTS_SCHEMA,
  sat: VISIT_SLOTS_SCHEMA,
});
