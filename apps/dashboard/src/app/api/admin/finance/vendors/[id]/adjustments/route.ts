import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isId, notFound, type IdCtx } from '@/features/orders/routes';
import { withPanelSession } from '@/lib/auth/panel-session';
import { apiFetch } from '@/lib/api-client';
import { invalidBody, langOf } from '@/lib/route';

const AdjustmentSchema = z.object({
  type: z.enum(['credit', 'debit']),
  amountHalalas: z.number().int().min(1),
  reason: z.string().trim().min(3).max(300),
});

export async function POST(req: NextRequest, { params }: IdCtx) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  const key = req.headers.get('idempotency-key') ?? '';
  if (!z.uuid().safeParse(key).success) {
    return NextResponse.json(
      { code: 'VALIDATION_FAILED', details: [{ field: 'Idempotency-Key', constraints: ['isUuid'] }] },
      { status: 400 },
    );
  }
  const parsed = AdjustmentSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) =>
    parsed.success
      ? apiFetch(`/v1/admin/finance/vendors/${id}/adjustments`, {
          method: 'POST',
          token,
          lang: langOf(req),
          headers: { 'Idempotency-Key': key },
          body: JSON.stringify(parsed.data),
        })
      : invalidBody(parsed.error),
  );
}
