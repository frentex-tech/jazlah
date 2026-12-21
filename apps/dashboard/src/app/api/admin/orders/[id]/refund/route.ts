import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { ordersBackend } from '@/features/orders/backend';
import { isId, notFound, type IdCtx } from '@/features/orders/routes';
import { RefundSchema } from '@/features/orders/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «استرداد» of a returned order: admins only; the page sends one Idempotency-Key per attempt, so a retried click refunds nothing twice.
export async function POST(req: NextRequest, { params }: IdCtx) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  const key = req.headers.get('idempotency-key') ?? '';
  if (!z.uuid().safeParse(key).success) return NextResponse.json({ code: 'VALIDATION_FAILED', details: [{ field: 'Idempotency-Key', constraints: ['isUuid'] }] }, { status: 400 });
  const parsed = RefundSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? ordersBackend().refund(token, langOf(req), id, key, parsed.data) : invalidBody(parsed.error)));
}
