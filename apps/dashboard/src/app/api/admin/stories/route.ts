import type { NextRequest } from 'next/server';
import { queryOf } from '@/features/admin-vendors/schema';
import { storiesBackend } from '@/features/stories/backend';
import { OfferStorySchema, StoryQuerySchema } from '@/features/stories/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «مراجعة القصص»: the stories in one state (and of one kind of author), newest first, by cursor; and Jazlah's own story.
export function GET(req: NextRequest) {
  const p = StoryQuerySchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'admin', async (token) => (p.success ? await storiesBackend().list(token, langOf(req), p.data) : invalidBody(p.error)));
}

export async function POST(req: NextRequest) {
  const p = OfferStorySchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (p.success ? await storiesBackend().create(token, langOf(req), p.data) : invalidBody(p.error)));
}
