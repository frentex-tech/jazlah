import type { NextRequest } from 'next/server';
import { adhaBackend } from '@/features/adha/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// The season form's cut picker (#132): every active cutting style, oldest first.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => adhaBackend().cuttingStyles(token, langOf(req)));
}
