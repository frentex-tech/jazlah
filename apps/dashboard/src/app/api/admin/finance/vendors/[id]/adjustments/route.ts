import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { isId, notFound, type IdCtx } from '@/features/orders/routes';
import { withPanelSession } from '@/lib/auth/panel-session';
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
  return withPanelSession(req, 'admin', async (token) => {
    if (!parsed.success) return invalidBody(parsed.error);
    const base = process.env.API_BASE_URL ?? 'http://localhost:3001';
    const res = await fetch(`${base}/v1/admin/finance/vendors/${id}/adjustments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Accept-Language': langOf(req),
        'Content-Type': 'application/json',
        'Idempotency-Key': key,
      },
      body: JSON.stringify(parsed.data),
      cache: 'no-store',
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) return { ok: false as const, code: data?.code ?? 'INTERNAL_ERROR', status: res.status };
    return { ok: true as const, data };
  });
}
