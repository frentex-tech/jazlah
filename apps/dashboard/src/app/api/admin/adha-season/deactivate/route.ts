import type { NextRequest } from 'next/server';
import { adhaBackend } from '@/features/adha/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// The season switch (#132): no body; answers the season (the GET shape).
export function POST(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => adhaBackend().deactivate(token, langOf(req)));
}
