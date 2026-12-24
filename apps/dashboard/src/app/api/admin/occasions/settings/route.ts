import type { NextRequest } from 'next/server';
import { occasionsBackend } from '@/features/occasions/backend';
import { OccasionSettingsSchema } from '@/features/occasions/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// The «المناسبات» settings tab (#123, contract §9): open whatever the flag; PUT is a full replace.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => occasionsBackend().settings(token, langOf(req)));
}

export async function PUT(req: NextRequest) {
  const body = OccasionSettingsSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? occasionsBackend().updateSettings(token, langOf(req), body.data) : invalidBody(body.error)));
}
