import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { walletBackend } from '@/features/wallet/backend';
import { ADJUST_MAX, ADJUST_MIN } from '@/features/wallet/types';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const AdjustSchema = z.strictObject({
  type: z.enum(['credit', 'debit']),
  amountHalalas: z.int().min(ADJUST_MIN).max(ADJUST_MAX),
  reason: z.string().trim().min(3).max(500),
});

/** Credit or debit (CAN-DSH-1); the page sends one Idempotency-Key per attempt, so a retried click moves nothing twice. */
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const key = req.headers.get('idempotency-key') ?? '';
  if (!z.uuid().safeParse(key).success) return NextResponse.json({ code: 'VALIDATION_FAILED', details: [{ field: 'Idempotency-Key', constraints: ['isUuid'] }] }, { status: 400 });
  const parsed = AdjustSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? walletBackend().adjust(token, langOf(req), id, key, parsed.data) : invalidBody(parsed.error)));
}
