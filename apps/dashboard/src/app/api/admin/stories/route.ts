import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { queryOf } from '@/features/admin-vendors/schema';
import { storiesBackend } from '@/features/stories/backend';
import { STORY_STATUSES } from '@/features/stories/types';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const QuerySchema = z.object({ status: z.enum(STORY_STATUSES).default('pending'), cursor: z.string().max(500).optional() });

// «مراجعة القصص»: the stories in one state, newest first, by cursor.
export function GET(req: NextRequest) {
  const p = QuerySchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'admin', async (token) => (p.success ? await storiesBackend().list(token, langOf(req), p.data) : invalidBody(p.error)));
}
