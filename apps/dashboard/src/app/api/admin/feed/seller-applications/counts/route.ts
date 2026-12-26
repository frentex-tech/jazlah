import type { NextRequest } from 'next/server';
import { feedBackend } from '@/features/feed/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// Seller application counts per status, whatever the search.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => feedBackend().applicationCounts(token, langOf(req)));
}
