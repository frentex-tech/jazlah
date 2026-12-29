import type { NextRequest } from 'next/server';
import { visitsBackend } from '@/features/visits/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// The store's weekday and date overrides with the admin defaults (§3.6).
export function GET(req: NextRequest) {
  return withPanelSession(req, 'vendor', (token) => visitsBackend().overrides(token, langOf(req)));
}
