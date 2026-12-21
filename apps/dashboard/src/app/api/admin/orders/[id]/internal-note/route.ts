import type { NextRequest } from 'next/server';
import { ordersBackend } from '@/features/orders/backend';
import { isId, notFound, type IdCtx } from '@/features/orders/routes';
import { InternalNoteSchema } from '@/features/orders/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «ملاحظة داخلية» (ADM-DSH-2): the admins' note on an order; empty clears it.
export async function PATCH(req: NextRequest, ctx: IdCtx) {
  const { id } = await ctx.params;
  if (!isId(id)) return notFound();
  const body = InternalNoteSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? ordersBackend().setInternalNote(token, langOf(req), id, body.data.note) : invalidBody(body.error)));
}
