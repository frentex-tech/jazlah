import type { NextRequest } from 'next/server';
import { feedBackend } from '@/features/feed/backend';
import { SettingsSchema } from '@/features/feed/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// The «سوق الأعلاف» settings (feed.md §6): open whatever the flag; PUT is a full replace.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => feedBackend().settings(token, langOf(req)));
}

export async function PUT(req: NextRequest) {
  const body = SettingsSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? feedBackend().updateSettings(token, langOf(req), body.data) : invalidBody(body.error)));
}
