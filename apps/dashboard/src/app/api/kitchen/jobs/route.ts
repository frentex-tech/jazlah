import type { NextRequest } from 'next/server';
import { kitchenBoardBackend } from '@/features/kitchen-board/backend';
import { JobsQuerySchema } from '@/features/kitchen-board/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «اليوم والقادم» (131:79506): the kitchen's jobs of a range of Riyadh days (at most 7), with the column counts.
export function GET(req: NextRequest) {
  const parsed = JobsQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'kitchen', async (token) => (parsed.success ? kitchenBoardBackend().jobs(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
