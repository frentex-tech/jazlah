import type { NextRequest } from 'next/server';
import { queryOf } from '@/features/admin-vendors/schema';
import { financeBackend, ownerOnly } from '@/features/finance/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';
import { VendorPayoutsQuerySchema } from '@/features/finance/schema';

// The signed-in store's payouts (cursor).
export function GET(req: NextRequest) {
  const parsed = VendorPayoutsQuerySchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'vendor', async (token) => (parsed.success ? ownerOnly(financeBackend().vendorPayouts(token, langOf(req), parsed.data)) : invalidBody(parsed.error)));
}
