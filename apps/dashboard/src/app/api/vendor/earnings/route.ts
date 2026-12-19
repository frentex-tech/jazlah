import type { NextRequest } from 'next/server';
import { queryOf } from '@/features/admin-vendors/schema';
import { financeBackend, ownerOnly } from '@/features/finance/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';
import { RangeSchema } from '@/features/finance/schema';

// The signed-in store's earnings of a range, with its next payout and account (owner only).
export function GET(req: NextRequest) {
  const parsed = RangeSchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'vendor', async (token) => (parsed.success ? ownerOnly(financeBackend().earnings(token, langOf(req), parsed.data)) : invalidBody(parsed.error)));
}
