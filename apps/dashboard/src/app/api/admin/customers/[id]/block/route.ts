import type { NextRequest } from 'next/server';
import { customersBackend } from '@/features/customers/backend';
import { BlockSchema } from '@/features/customers/schema';
import { isId, notFound, type IdCtx } from '@/features/orders/routes';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «تعليق الحساب» (ADM-DSH-2): blocks with the admin's reason.
export async function POST(req: NextRequest, ctx: IdCtx) {
  const { id } = await ctx.params;
  if (!isId(id)) return notFound();
  const body = BlockSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? customersBackend().block(token, langOf(req), id, body.data.reason) : invalidBody(body.error)));
}
