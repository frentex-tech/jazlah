import { z } from 'zod';

/** `occasion_settings.arrival_windows`, read back through this schema (R21). */
export const OCCASION_ARRIVAL_WINDOWS_SCHEMA = z.array(
  z.object({ start: z.string(), end: z.string() }),
);
