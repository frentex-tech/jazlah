import { z } from 'zod';
import { addDays } from '@/lib/date';
import { KITCHEN_ACTIONS } from '@/features/kitchens/contract.tmp';

// The queries the kitchen routes accept (route files may export only their handlers). §5.8: a range of at most 7 days.
export const JobsQuerySchema = z
  .object({ from: z.iso.date(), to: z.iso.date() })
  .refine(({ from, to }) => from <= to && to <= addDays(from, 6), 'range');
export const FinishedQuerySchema = z.object({ cursor: z.string().max(200).optional() });
export const ActionSchema = z.enum(KITCHEN_ACTIONS);
