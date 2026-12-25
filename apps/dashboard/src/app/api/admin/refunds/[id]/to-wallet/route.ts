import type { NextRequest } from 'next/server';
import { isId, notFound, type IdCtx } from '@/features/orders/routes';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

export async function POST(req: NextRequest, { params }: IdCtx) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  return withPanelSession(req, 'admin', async (token) => {
    const base = process.env.API_BASE_URL ?? 'http://localhost:3001';
    const res = await fetch(`${base}/v1/admin/refunds/${id}/to-wallet`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Accept-Language': langOf(req) },
      cache: 'no-store',
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) return { ok: false as const, code: data?.code ?? 'INTERNAL_ERROR', status: res.status };
    return { ok: true as const, data };
  });
}
