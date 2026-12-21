import type { NextRequest } from 'next/server';
import { deliveryBackend } from '@/features/delivery/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// The shipments (DLV-DSH-1): newest first, one page.
export function GET(req: NextRequest) {
  const cursor = req.nextUrl.searchParams.get('cursor')?.slice(0, 200) || undefined;
  return withPanelSession(req, 'admin', (token) => deliveryBackend().shipments(token, langOf(req), { cursor }));
}
