import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { campaignsBackend } from '@/features/campaigns/backend';
import { SendSchema } from '@/features/campaigns/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// A draft is sent (now or at `scheduledAt`); a scheduled campaign is cancelled.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await params;
  if (!z.uuid().safeParse(id).success || (action !== 'send' && action !== 'cancel')) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  if (action === 'cancel') return withPanelSession(req, 'admin', (token) => campaignsBackend().cancel(token, langOf(req), id));
  const parsed = SendSchema.safeParse(await req.json().catch(() => ({})));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? campaignsBackend().send(token, langOf(req), id, parsed.data) : invalidBody(parsed.error)));
}
