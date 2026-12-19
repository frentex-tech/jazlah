import type { NextRequest } from 'next/server';
import { queryOf } from '@/features/admin-vendors/schema';
import { ordersBackend } from '@/features/orders/backend';
import { BoardQuerySchema } from '@/features/orders/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// The admin's live orders board (VOP-DSH-1): one Riyadh day, a column per status.
export function GET(req: NextRequest) {
  const parsed = BoardQuerySchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? ordersBackend().board(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
