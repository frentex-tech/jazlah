import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { financeBackend } from '@/features/finance/backend';
import { MarkPaidSchema } from '@/features/finance/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// Records the bank transfer of a scheduled payout (audited by the API); PAYOUT_NOT_PAYABLE once paid or on hold.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const parsed = MarkPaidSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? financeBackend().markPaid(token, langOf(req), id, parsed.data) : invalidBody(parsed.error)));
}
