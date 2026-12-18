import type { NextRequest } from 'next/server';
import { customersBackend } from '@/features/customers/backend';
import { isId, notFound, type IdCtx } from '@/features/orders/routes';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// «إلغاء التعليق» (ADM-DSH-2).
export async function POST(req: NextRequest, ctx: IdCtx) {
  const { id } = await ctx.params;
  if (!isId(id)) return notFound();
  return withPanelSession(req, 'admin', (token) => customersBackend().unblock(token, langOf(req), id));
}
