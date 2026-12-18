import type { NextRequest } from 'next/server';
import { loyaltyBackend } from '@/features/loyalty/backend';
import { LoyaltySettingsSchema } from '@/features/loyalty/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «قواعد الكسب» of «النقاط والمكافآت» (#174).
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => loyaltyBackend().settings(token, langOf(req)));
}

export async function PUT(req: NextRequest) {
  const body = LoyaltySettingsSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? loyaltyBackend().updateSettings(token, langOf(req), body.data) : invalidBody(body.error)));
}
