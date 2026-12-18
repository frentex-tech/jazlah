import { z } from 'zod';
import { CUSTOMER_STATUSES } from './types';

// The customers routes' query and bodies (route files may export only their handlers).
export const CustomerQuerySchema = z.object({ status: z.enum(CUSTOMER_STATUSES).optional(), q: z.string().trim().min(1).max(100).optional(), cursor: z.string().max(200).optional() });
export const BlockSchema = z.object({ reason: z.string().trim().min(1).max(500) });
