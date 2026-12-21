import type { NextRequest } from 'next/server';
import { deliveryBackend } from '@/features/delivery/backend';
import { isId, notFound, type IdCtx } from '@/features/orders/routes';
import { CourierSchema } from '@/features/orders/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «تعيين مندوب» from the shipments page (QA U-6): the `delivery` area assigns without opening the order.
export async function POST(req: NextRequest, { params }: IdCtx) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  const body = CourierSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? deliveryBackend().assign(token, langOf(req), id, body.data) : invalidBody(body.error)));
}
