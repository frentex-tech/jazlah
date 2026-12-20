import type { NextRequest } from 'next/server';
import { storiesBackend } from '@/features/stories/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// The review tabs' counts.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => storiesBackend().counts(token, langOf(req)));
}
