import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { deliveryBackend } from '@/features/delivery/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const SettlementSchema = z.object({
  provider: z.string().trim().min(1).max(100),
  reference: z.string().trim().min(1).max(100),
  period: z.string().trim().min(1).max(50),
  shipmentIds: z.array(z.uuid()).min(1).max(500),
});

// A pending batch of delivered cash (DLV-DSH-1); the API works out its total.
export async function POST(req: NextRequest) {
  const body = SettlementSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? deliveryBackend().createSettlement(token, langOf(req), body.data) : invalidBody(body.error)));
}
