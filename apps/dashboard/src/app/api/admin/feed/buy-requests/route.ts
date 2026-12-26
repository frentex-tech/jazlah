import type { NextRequest } from 'next/server';
import { feedBackend } from '@/features/feed/backend';
import { RequestQuerySchema } from '@/features/feed/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «طلبات الشراء» (§5.3): newest first.
export function GET(req: NextRequest) {
  const parsed = RequestQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? feedBackend().requests(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
