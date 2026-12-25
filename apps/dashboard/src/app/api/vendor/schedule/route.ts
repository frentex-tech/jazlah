import type { NextRequest } from 'next/server';
import { scheduleBackend } from '@/features/vendor-schedule/backend';
import { WeekSchema } from '@/features/vendor-schedule/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

export function GET(req: NextRequest) {
  return withPanelSession(req, 'vendor', (token) => scheduleBackend().get(token, langOf(req)));
}

export async function PUT(req: NextRequest) {
  const parsed = WeekSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'vendor', async (token) => (parsed.success ? scheduleBackend().setWeek(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
