import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { ratingsBackend } from '@/features/ratings/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const QuerySchema = z.object({
  vendorId: z.uuid().optional(),
  hidden: z.enum(['true', 'false']).optional(),
  maxStars: z.coerce.number().int().min(1).max(5).optional(),
  cursor: z.string().max(200).optional(),
});

// The ratings moderation list (RAT-DSH-1): newest first, with the page's filters.
export function GET(req: NextRequest) {
  const parsed = QuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? ratingsBackend().list(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
