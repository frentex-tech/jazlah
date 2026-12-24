import type { NextRequest } from 'next/server';
import { kitchenBoardBackend } from '@/features/kitchen-board/backend';
import { FinishedQuerySchema } from '@/features/kitchen-board/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «المنتهية» (410:39150): picked-up and cancelled jobs of the last 30 days, newest first, paged.
export function GET(req: NextRequest) {
  const parsed = FinishedQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'kitchen', async (token) => (parsed.success ? kitchenBoardBackend().finished(token, langOf(req), parsed.data.cursor) : invalidBody(parsed.error)));
}
