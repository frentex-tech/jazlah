import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { queryOf } from '@/features/admin-vendors/schema';
import { vendorStoriesBackend } from '@/features/stories/backend';
import { OfferStorySchema } from '@/features/stories/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «قصصي»: the store's own stories, newest first (cursor); and a new one.
export function GET(req: NextRequest) {
  const p = z.object({ cursor: z.string().max(500).optional() }).safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'vendor', async (token) => (p.success ? await vendorStoriesBackend().list(token, langOf(req), p.data) : invalidBody(p.error)));
}

export async function POST(req: NextRequest) {
  const p = OfferStorySchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'vendor', async (token) => (p.success ? await vendorStoriesBackend().create(token, langOf(req), p.data) : invalidBody(p.error)));
}
