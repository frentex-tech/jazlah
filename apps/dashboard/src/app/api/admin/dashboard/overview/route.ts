import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { homeBackend } from '@/features/home/backend';
import { RANGES } from '@/features/home/types';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// The admin home's figures (ADM-DSH-1): `range` 7d (default), 14d or 30d.
export function GET(req: NextRequest) {
  const p = z.enum(RANGES).default('7d').safeParse(req.nextUrl.searchParams.get('range') ?? undefined);
  return withPanelSession(req, 'admin', async (token) => (p.success ? await homeBackend().admin(token, langOf(req), p.data) : invalidBody(p.error)));
}
