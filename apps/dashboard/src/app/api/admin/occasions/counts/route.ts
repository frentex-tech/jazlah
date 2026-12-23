import type { NextRequest } from 'next/server';
import { occasionsBackend } from '@/features/occasions/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// The queue's tab counts (#123), whatever the filters.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => occasionsBackend().counts(token, langOf(req)));
}
