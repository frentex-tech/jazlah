import { z } from 'zod';
export const shipmentSnapshotsSchema = z.object({
  pickupPoint: z.object({
    kind: z.enum(['vendor', 'kitchen']),
    id: z.string(),
    name: z.string(),
    phone: z.string().nullable(),
    latitude: z.number().nullable(),
    longitude: z.number().nullable(),
    address: z.string().nullable(),
  }),
  deliveryAddress: z.object({
    name: z.string(),
    phone: z.string(),
    latitude: z.number(),
    longitude: z.number(),
    city: z.string().nullable(),
    district: z.string().nullable(),
    street: z.string().nullable(),
    building: z.string().nullable(),
    instructions: z.string().nullable(),
  }),
});
