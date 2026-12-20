import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { staffBackend } from '@/features/staff/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const QuerySchema = z.object({
  actorId: z.uuid().optional(),
  action: z.string().max(100).regex(/^[a-z_-]+(\.[a-z_-]+)*$/).optional(), // `domain.entity.action`, as the API caps it
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  q: z.string().trim().max(64).optional(),
  cursor: z.string().max(200).optional(),
});

// The audit log (ADM-DSH-1): newest first, filtered by staff member, action and date.
export function GET(req: NextRequest) {
  const parsed = QuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? staffBackend().audit(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
