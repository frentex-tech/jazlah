import type { NextRequest } from 'next/server';
import { queryOf } from '@/features/admin-vendors/schema';
import { financeBackend } from '@/features/finance/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';
import { PayoutsQuerySchema } from '@/features/finance/schema';

// The weekly payouts (cursor), by status or store.
export function GET(req: NextRequest) {
  const parsed = PayoutsQuerySchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? financeBackend().payouts(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
