import type { NextRequest } from 'next/server';
import { feedBackend } from '@/features/feed/backend';
import { ReportQuerySchema } from '@/features/feed/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «بلاغات المحادثات» and the post reports (§5.4): newest first.
export function GET(req: NextRequest) {
  const parsed = ReportQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? feedBackend().reports(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
