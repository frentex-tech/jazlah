import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { deliveryBackend } from '@/features/delivery/backend';
import { SHIPMENT_STATUSES } from '@/features/delivery/types';
import { isId, notFound, type IdCtx } from '@/features/orders/routes';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const StatusSchema = z.object({ status: z.enum(SHIPMENT_STATUSES) });

// A manual shipment move (DLV-DSH-1); the order moves with it.
export async function POST(req: NextRequest, { params }: IdCtx) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  const body = StatusSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? deliveryBackend().setStatus(token, langOf(req), id, body.data.status) : invalidBody(body.error)));
}
