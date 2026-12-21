import type { NextRequest } from 'next/server';
import { deliveryBackend } from '@/features/delivery/backend';
import { isId, notFound, type IdCtx } from '@/features/orders/routes';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// A pending batch's cash received (DLV-DSH-1).
export async function POST(req: NextRequest, { params }: IdCtx) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  return withPanelSession(req, 'admin', (token) => deliveryBackend().settle(token, langOf(req), id));
}
