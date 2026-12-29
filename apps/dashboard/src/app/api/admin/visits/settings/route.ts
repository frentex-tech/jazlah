import type { NextRequest } from 'next/server';
import { visitSettingsBackend } from '@/features/admin-visits/settings-backend';
import { VisitSettingsSchema } from '@/features/admin-visits/settings-schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «زيارات المزارع» settings (#168, visits.md §5.4): open whatever the flag (§1); PUT is a full replace.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => visitSettingsBackend().settings(token, langOf(req)));
}

export async function PUT(req: NextRequest) {
  const body = VisitSettingsSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? visitSettingsBackend().updateSettings(token, langOf(req), body.data) : invalidBody(body.error)));
}
