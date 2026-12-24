import { z } from 'zod';

const point = z.object({ latitude: z.number(), longitude: z.number() });

/** The part of `orders.vendor_snapshot` a cooking job shows: the store's name (R21). */
export const COOKING_VENDOR_SNAPSHOT_SCHEMA = z.object({
  name: z.object({ ar: z.string(), en: z.string() }),
});

/** The part of `orders.address_snapshot` a cooking job weighs: the delivery point; null without an address. */
export const COOKING_ADDRESS_SNAPSHOT_SCHEMA = z
  .object({ location: point })
  .nullable();
