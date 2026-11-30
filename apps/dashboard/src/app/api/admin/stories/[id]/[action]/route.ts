import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { ReasonSchema } from '@/features/admin-vendors/schema';
import { storiesBackend } from '@/features/stories/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// Publish a pending story, or reject it with a reason shown to the customer.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await params;
  if ((action !== 'approve' && action !== 'reject') || !z.string().uuid().safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const body = action === 'reject' ? await req.json().catch(() => null) : null;
  return withPanelSession<unknown>(req, 'admin', async (token) => {
    if (action === 'approve') return await storiesBackend().approve(token, langOf(req), id);
    const p = ReasonSchema.safeParse(body);
    return p.success ? await storiesBackend().reject(token, langOf(req), id, p.data.reason) : invalidBody(p.error);
  });
}
