import type { NextRequest } from 'next/server';
import { feedBackend } from '@/features/feed/backend';
import { ApplicationQuerySchema } from '@/features/feed/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «طلبات البائعين» (#151, moderation.md §5.2): pending first, oldest first.
export function GET(req: NextRequest) {
  const parsed = ApplicationQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? feedBackend().applications(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
