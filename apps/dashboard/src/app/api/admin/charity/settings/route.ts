import type { NextRequest } from 'next/server';
import { charityBackend } from '@/features/charity/backend';
import { CharitySettingsSchema } from '@/features/charity/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// Sahm Al-Khair rules (FR-ADM-13): the settings tab «سهم الخير».
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => charityBackend().settings(token, langOf(req)));
}

export async function PUT(req: NextRequest) {
  const body = CharitySettingsSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? charityBackend().updateSettings(token, langOf(req), body.data) : invalidBody(body.error)));
}
