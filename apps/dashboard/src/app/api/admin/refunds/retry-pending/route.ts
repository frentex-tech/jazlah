import type { NextRequest } from 'next/server';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

export async function POST(req: NextRequest) {
  return withPanelSession(req, 'admin', async (token) => {
    const base = process.env.API_BASE_URL ?? 'http://localhost:3001';
    const res = await fetch(`${base}/v1/admin/refunds/retry-pending`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Accept-Language': langOf(req) },
      cache: 'no-store',
    });
    const data = await res.json().catch(() => null);
    if (!res.ok) return { ok: false as const, code: data?.code ?? 'INTERNAL_ERROR', status: res.status };
    return { ok: true as const, data };
  });
}
