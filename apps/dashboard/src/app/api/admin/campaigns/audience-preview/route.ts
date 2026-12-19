import type { NextRequest } from 'next/server';
import { campaignsBackend } from '@/features/campaigns/backend';
import { PreviewSchema } from '@/features/campaigns/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// The composer's live count: how many consenting customers a segment reaches.
export async function POST(req: NextRequest) {
  const parsed = PreviewSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? campaignsBackend().preview(token, langOf(req), parsed.data.segment) : invalidBody(parsed.error)));
}
