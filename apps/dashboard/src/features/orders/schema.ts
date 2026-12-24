import { z } from 'zod';
import type { Schemas } from '@/api/client';
import { METHODS, NOTE_MAX, STATUSES, type CancelBody, type RefundBody } from './types';

// The bodies and queries our order routes accept, checked before the call (the API checks them again).
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
export const OrderQuerySchema = z.object({
  status: z.enum(STATUSES).optional(),
  paymentMethod: z.enum(METHODS).optional(),
  vendorId: z.string().uuid().optional(),
  fulfilmentDate: day.optional(),
  q: z.string().trim().min(1).max(100).optional(),
  cursor: z.string().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(50).optional(),
  refundPending: z.enum(['true', 'false']).optional(),
});
export const ExportQuerySchema = z.object({ from: day, to: day, status: z.enum(STATUSES).optional(), vendorId: z.string().uuid().optional() });
export const BoardQuerySchema = z.object({ date: day, vendorId: z.string().uuid().optional() });
export const InternalNoteSchema = z.object({ note: z.string().trim().max(NOTE_MAX) }) satisfies z.ZodType<Schemas['UpdateOrderInternalNoteDto'], unknown>;
export const CourierSchema = z.object({ courierName: z.string().trim().min(1).max(120), courierPhone: z.string().regex(/^\+9665\d{8}$/) });
export const FreshnessUploadSchema = z.object({
  purpose: z.literal('freshness.media'),
  contentType: z.enum(['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/quicktime']),
  fileName: z.string().max(255).optional(),
});
export const FreshnessSchema = z.object({
  slaughteredAt: z.iso.datetime({ offset: true }),
  mediaIds: z.array(z.uuid()).min(1).max(10),
});
export const StartPreparingSchema = z.object({ slaughteredAt: z.iso.datetime({ offset: true }).optional() });
export const TransitionSchema = StartPreparingSchema.extend({ to: z.enum(STATUSES), note: z.string().trim().max(500).optional() });
export const CancelSchema = z.object({ reason: z.string().trim().min(3).max(500), refundTo: z.enum(['card', 'wallet']), refundHalalas: z.number().int().min(0).max(100_000_000).optional() }) satisfies z.ZodType<CancelBody, unknown>;
export const RefundSchema = CancelSchema.extend({ refundHalalas: z.number().int().min(1).max(100_000_000).optional() }) satisfies z.ZodType<RefundBody, unknown>;
export const RescheduleSchema = z.object({ date: day, slotId: z.uuid().optional() });
