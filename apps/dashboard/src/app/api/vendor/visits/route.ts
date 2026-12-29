import type { NextRequest } from 'next/server';
import { visitsBackend } from '@/features/visits/backend';
import { BookingListQuerySchema } from '@/features/visits/route-schemas';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// The store's bookings (§5.3): `startsAt` ascending.
export function GET(req: NextRequest) {
  const parsed = BookingListQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'vendor', async (token) => (parsed.success ? visitsBackend().bookings(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
