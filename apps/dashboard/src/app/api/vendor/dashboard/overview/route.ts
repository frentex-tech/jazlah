import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { homeBackend } from '@/features/home/backend';
import { RANGES } from '@/features/home/types';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// The vendor home's figures, the signed-in store's own orders: `range` 7d (default), 14d or 30d.
export function GET(req: NextRequest) {
  const p = z.enum(RANGES).default('7d').safeParse(req.nextUrl.searchParams.get('range') ?? undefined);
  return withPanelSession(req, 'vendor', async (token) => (p.success ? await homeBackend().vendor(token, langOf(req), p.data) : invalidBody(p.error)));
}
