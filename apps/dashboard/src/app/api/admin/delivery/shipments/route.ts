import type { NextRequest } from 'next/server';
import { deliveryBackend } from '@/features/delivery/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { SHIPMENT_STATUSES, type ShipmentStatus } from '@/features/delivery/types';
import { langOf } from '@/lib/route';

const DAY = /^\d{4}-\d{2}-\d{2}$/;

// The shipments (DLV-DSH-1): newest first, one page, optionally of one status and delivery days (QA U-2); a malformed one is dropped.
export function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams;
  const cursor = q.get('cursor')?.slice(0, 200) || undefined;
  const asked = q.get('status') as ShipmentStatus | null;
  const status = asked && SHIPMENT_STATUSES.includes(asked) ? asked : undefined;
  const day = (k: 'from' | 'to') => (DAY.test(q.get(k) ?? '') ? q.get(k)! : undefined);
  return withPanelSession(req, 'admin', (token) => deliveryBackend().shipments(token, langOf(req), { cursor, status, from: day('from'), to: day('to') }));
}
