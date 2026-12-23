import type { NextRequest } from 'next/server';
import { adhaBackend } from '@/features/adha/backend';
import { SeasonBodySchema } from '@/features/adha/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «إعدادات الأضحى» (#132): the season, NOT_FOUND before the first save; PUT replaces it whole.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => adhaBackend().season(token, langOf(req)));
}

export async function PUT(req: NextRequest) {
  const body = SeasonBodySchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? adhaBackend().replace(token, langOf(req), body.data) : invalidBody(body.error)));
}
