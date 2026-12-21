import type { NextRequest } from 'next/server';
import { deliveryBackend } from '@/features/delivery/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// Cash on delivery not settled yet (DLV-DSH-1), pending batches included.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => deliveryBackend().codOutstanding(token, langOf(req)));
}
