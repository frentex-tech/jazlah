import type { NextRequest } from 'next/server';
import { visitsBackend } from '@/features/admin-visits/backend';
import { VisitQuerySchema } from '@/features/admin-visits/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «زيارات المزارع» (#168): every booking, `startsAt` ascending (visits.md §5.4).
export function GET(req: NextRequest) {
  const parsed = VisitQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? visitsBackend().list(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
