import type { NextRequest } from 'next/server';
import { occasionsBackend } from '@/features/occasions/backend';
import { OccasionQuerySchema } from '@/features/occasions/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «طلبات المناسبات» (#123): the queue, needs_quote first unless a status is asked.
export function GET(req: NextRequest) {
  const parsed = OccasionQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? occasionsBackend().list(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
