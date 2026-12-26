import type { NextRequest } from 'next/server';
import { feedBackend } from '@/features/feed/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// The buy requests' tab counts, whatever the filters.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => feedBackend().requestCounts(token, langOf(req)));
}
