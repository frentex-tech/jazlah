import type { NextRequest } from 'next/server';
import { deliveryBackend } from '@/features/delivery/backend';
import { isId, notFound, type IdCtx } from '@/features/orders/routes';
import { RescheduleSchema } from '@/features/orders/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «إعادة جدولة» from the shipments page (QA U-6): the order's new day, answered with its shipment, so staff with only the
// `delivery` area never read the order itself (the order page's route reads it again, which needs `orders`).
export async function POST(req: NextRequest, { params }: IdCtx) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  const body = RescheduleSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? deliveryBackend().reschedule(token, langOf(req), id, body.data.date, body.data.slotId) : invalidBody(body.error)));
}
