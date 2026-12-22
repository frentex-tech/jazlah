import type { NextRequest } from 'next/server';
import { isId, notFound, type IdCtx } from '@/features/orders/routes';
import { withPanelSession } from '@/lib/auth/panel-session';
import { apiFetch } from '@/lib/api-client';
import { langOf } from '@/lib/route';

export async function POST(req: NextRequest, { params }: IdCtx) {
  const { id } = await params;
  if (!isId(id)) return notFound();
  return withPanelSession(req, 'admin', (token) =>
    apiFetch(`/v1/admin/refunds/${id}/to-wallet`, {
      method: 'POST',
      token,
      lang: langOf(req),
    }),
  );
}
