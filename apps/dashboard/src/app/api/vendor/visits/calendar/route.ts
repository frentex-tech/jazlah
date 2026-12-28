import type { NextRequest } from 'next/server';
import { visitsBackend } from '@/features/visits/backend';
import { CalendarQuerySchema } from '@/features/visits/route-schemas';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// The slots of each day with seats booked (§5.3), at most 31 days.
export function GET(req: NextRequest) {
  const parsed = CalendarQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'vendor', async (token) => (parsed.success ? visitsBackend().calendar(token, langOf(req), parsed.data.from, parsed.data.to) : invalidBody(parsed.error)));
}
