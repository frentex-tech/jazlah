import type { NextRequest } from 'next/server';
import { loyaltyBackend } from '@/features/loyalty/backend';
import { LoyaltyTiersSchema } from '@/features/loyalty/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «مستويات العضوية» of «النقاط والمكافآت» (#174): the gold and platinum thresholds.
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => loyaltyBackend().tiers(token, langOf(req)));
}

export async function PUT(req: NextRequest) {
  const body = LoyaltyTiersSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? loyaltyBackend().updateTiers(token, langOf(req), body.data) : invalidBody(body.error)));
}
