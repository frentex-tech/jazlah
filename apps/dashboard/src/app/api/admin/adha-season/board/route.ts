import type { NextRequest } from 'next/server';
import { queryOf } from '@/features/admin-vendors/schema';
import { adhaBackend } from '@/features/adha/backend';
import { BoardQuerySchema } from '@/features/adha/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «لوحة الأيام» (#132): each season day's bookings, per slot and per vendor; `vendorId` narrows it.
export function GET(req: NextRequest) {
  const parsed = BoardQuerySchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? adhaBackend().board(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
