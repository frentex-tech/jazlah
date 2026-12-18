import { z } from 'zod';
import { RULES } from './types';

// UpdateLoyaltySettingsDto as the route accepts it (route files may export only their handlers).
export const LoyaltySettingsSchema = z.object(
  Object.fromEntries(Object.entries(RULES).map(([k, [min, max]]) => [k, z.int().min(min).max(max)])) as { [K in keyof typeof RULES]: z.ZodInt },
);
