import type { NextRequest } from 'next/server';
import { kitchensBackend } from '@/features/kitchens/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// The «مهام الطبخ اليوم» card on «المطابخ»: the cooking-jobs summary with its defaults (contract §5.7).
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => kitchensBackend().cookingSummary(token, langOf(req)));
}
