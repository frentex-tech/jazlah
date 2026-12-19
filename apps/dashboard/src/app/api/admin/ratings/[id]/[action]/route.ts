import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { ratingsBackend } from '@/features/ratings/backend';
import { REASON_MAX } from '@/features/ratings/types';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const HideSchema = z.object({ reason: z.string().trim().min(1).max(REASON_MAX) });

// Hide a rating's comment (with a reason) or show it again; the API audits both.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await params;
  if (!z.uuid().safeParse(id).success || (action !== 'hide' && action !== 'unhide')) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  if (action === 'unhide') return withPanelSession(req, 'admin', async (token) => ratingsBackend().unhide(token, langOf(req), id));
  const parsed = HideSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? ratingsBackend().hide(token, langOf(req), id, parsed.data.reason) : invalidBody(parsed.error)));
}
