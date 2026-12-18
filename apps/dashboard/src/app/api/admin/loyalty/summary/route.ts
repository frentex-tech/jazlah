import type { NextRequest } from 'next/server';
import { loyaltyBackend } from '@/features/loyalty/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// The figures above «النقاط والمكافآت» (#174): points outstanding, redeemed, their value, members.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => loyaltyBackend().summary(token, langOf(req)));
}
