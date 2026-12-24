import type { NextRequest } from 'next/server';
import { kitchenBoardBackend } from '@/features/kitchen-board/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// The signed-in kitchen (§5.8): its name for the side nav; works with the flag off (D-10), then `kitchen: null`.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'kitchen', (token) => kitchenBoardBackend().me(token, langOf(req)));
}
