import type { NextRequest } from 'next/server';
import { complaintsBackend } from '@/features/complaints/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// Who a complaint can be assigned to.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => complaintsBackend().assignees(token, langOf(req)));
}
