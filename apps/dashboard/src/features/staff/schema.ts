import { z } from 'zod';
import { AREAS } from './types';

/** A role as sent: its name in both languages and its areas. */
export const RoleSchema = z.strictObject({
  name: z.strictObject({ ar: z.string().trim().min(2).max(40), en: z.string().trim().min(2).max(40) }),
  permissions: z.array(z.enum(AREAS)).max(AREAS.length),
});
