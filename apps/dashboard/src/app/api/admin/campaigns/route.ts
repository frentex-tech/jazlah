import type { NextRequest } from 'next/server';
import { queryOf } from '@/features/admin-vendors/schema';
import { campaignsBackend } from '@/features/campaigns/backend';
import { CampaignQuerySchema, CampaignSchema } from '@/features/campaigns/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// The admin campaigns (NOT-DSH-1): the list (cursor), and a new draft.
export function GET(req: NextRequest) {
  const parsed = CampaignQuerySchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? campaignsBackend().list(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}

export async function POST(req: NextRequest) {
  const parsed = CampaignSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? campaignsBackend().create(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
