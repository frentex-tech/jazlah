import type { NextRequest } from 'next/server';
import { storiesBackend } from '@/features/stories/backend';
import { SettingsSchema } from '@/features/stories/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «إعدادات القصص»: review before or after publishing, and how many hours a story shows.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => storiesBackend().settings(token, langOf(req)));
}

export async function PUT(req: NextRequest) {
  const p = SettingsSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (p.success ? await storiesBackend().saveSettings(token, langOf(req), p.data) : invalidBody(p.error)));
}
