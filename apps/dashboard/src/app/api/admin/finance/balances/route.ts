import type { NextRequest } from 'next/server';
import { queryOf } from '@/features/admin-vendors/schema';
import { financeBackend } from '@/features/finance/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';
import { BalancesQuerySchema } from '@/features/finance/schema';

// Every store's balance (cursor), optionally by status.
export function GET(req: NextRequest) {
  const parsed = BalancesQuerySchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? financeBackend().balances(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
