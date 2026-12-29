import type { NextRequest } from 'next/server';
import { visitsBackend } from '@/features/visits/backend';
import { VisitSettingsWriteSchema } from '@/features/visits/route-schemas';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// The fee, the fee credit and the farm (§5.3).
export function GET(req: NextRequest) {
  return withPanelSession(req, 'vendor', (token) => visitsBackend().settings(token, langOf(req)));
}

export async function PUT(req: NextRequest) {
  const parsed = VisitSettingsWriteSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'vendor', async (token) => (parsed.success ? visitsBackend().saveSettings(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
