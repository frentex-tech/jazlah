import type { NextRequest } from 'next/server';
import { feedBackend } from '@/features/feed/backend';
import { NewTypeSchema } from '@/features/feed/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «أنواع الأعلاف» (feed.md §4.7): open whatever the flag; hidden ones included.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => feedBackend().types(token, langOf(req)));
}

export async function POST(req: NextRequest) {
  const body = NewTypeSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? feedBackend().createType(token, langOf(req), body.data) : invalidBody(body.error)));
}
