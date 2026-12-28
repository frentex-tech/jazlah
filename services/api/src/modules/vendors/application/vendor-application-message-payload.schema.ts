import { z } from 'zod';

/**
 * The outbox payload of a vendor application message (outbox values are strings): the
 * application and the moment; an approval also carries the commission it was approved
 * with, in basis points.
 */
export const VENDOR_APPLICATION_MESSAGE_PAYLOAD = z.discriminatedUnion('kind', [
  z.object({ applicationId: z.uuid(), kind: z.literal('received') }),
  z.object({
    applicationId: z.uuid(),
    kind: z.literal('approved'),
    commissionBasisPoints: z.string().regex(/^\d+$/u).transform(Number),
  }),
  z.object({ applicationId: z.uuid(), kind: z.literal('rejected') }),
]);
