import { z } from 'zod';
import { JOB_STATUSES } from '@/features/kitchen-board/types';
import { COURIER_NAME } from './types';

// The queries and bodies the cooking-jobs routes accept (§5.7; route files may export only their handlers).
const day = z.iso.date();
export const JobQuerySchema = z.object({
  date: day.optional(),
  status: z.enum(JOB_STATUSES).optional(),
  kitchenId: z.uuid().optional(),
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
});
export const SummaryQuerySchema = z.object({ from: day.optional(), to: day.optional(), date: day.optional() });
export const RescheduleSchema = z.object({ date: day, slotId: z.uuid().optional() });
export const AssignSchema = z.object({ kitchenId: z.uuid() });
export const MeatSentSchema = z.object({
  courierName: z.string().trim().min(COURIER_NAME.min).max(COURIER_NAME.max),
  courierPhone: z.string().regex(/^\+9665\d{8}$/),
});
