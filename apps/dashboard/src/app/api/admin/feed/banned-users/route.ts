import type { NextRequest } from 'next/server';
import { feedBackend } from '@/features/feed/backend';
import { BannedQuerySchema } from '@/features/feed/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «الموقوفون» (§5.5): newest ban first.
export function GET(req: NextRequest) {
  const parsed = BannedQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? feedBackend().banned(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
