import type { NextRequest } from 'next/server';
import { staffBackend } from '@/features/staff/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// The signed-in admin's permissions, read again while the panel stays open (QA U-23).
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => staffBackend().me(token, langOf(req)));
}
