import type { NextRequest } from 'next/server';
import { deliveryBackend } from '@/features/delivery/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { SHIPMENT_STATUSES, type ShipmentStatus } from '@/features/delivery/types';
import { langOf } from '@/lib/route';

// The shipments (DLV-DSH-1): newest first, one page, optionally of one status (an unknown status is dropped).
export function GET(req: NextRequest) {
  const cursor = req.nextUrl.searchParams.get('cursor')?.slice(0, 200) || undefined;
  const asked = req.nextUrl.searchParams.get('status') as ShipmentStatus | null;
  const status = asked && SHIPMENT_STATUSES.includes(asked) ? asked : undefined;
  return withPanelSession(req, 'admin', (token) => deliveryBackend().shipments(token, langOf(req), { cursor, status }));
}
