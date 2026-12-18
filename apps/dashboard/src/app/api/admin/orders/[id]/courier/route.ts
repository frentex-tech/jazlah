import type { NextRequest } from 'next/server';
import { ordersBackend } from '@/features/orders/backend';
import { isId, notFound, type IdCtx } from '@/features/orders/routes';
import { CourierSchema } from '@/features/orders/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «تعيين مندوب» (ADM-DSH-2, manual delivery): the courier's name and mobile on the order's open shipment.
export async function POST(req: NextRequest, ctx: IdCtx) {
  const { id } = await ctx.params;
  if (!isId(id)) return notFound();
  const body = CourierSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? ordersBackend().assignCourier(token, langOf(req), id, body.data) : invalidBody(body.error)));
}
