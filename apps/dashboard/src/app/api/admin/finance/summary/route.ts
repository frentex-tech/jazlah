import type { NextRequest } from 'next/server';
import { queryOf } from '@/features/admin-vendors/schema';
import { financeBackend } from '@/features/finance/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';
import { RangeSchema } from '@/features/finance/schema';

// The finance KPIs of a range (FIN-DSH-1 «الأرصدة»): this month against the month before.
export function GET(req: NextRequest) {
  const parsed = RangeSchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? financeBackend().summary(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
