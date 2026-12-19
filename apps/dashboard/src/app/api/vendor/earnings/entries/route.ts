import type { NextRequest } from 'next/server';
import { queryOf } from '@/features/admin-vendors/schema';
import { financeBackend, ownerOnly } from '@/features/finance/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';
import { EntriesQuerySchema } from '@/features/finance/schema';

// The signed-in store's ledger entries of a range (cursor).
export function GET(req: NextRequest) {
  const parsed = EntriesQuerySchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'vendor', async (token) => (parsed.success ? ownerOnly(financeBackend().entries(token, langOf(req), parsed.data)) : invalidBody(parsed.error)));
}
