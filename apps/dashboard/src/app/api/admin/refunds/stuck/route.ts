import type { NextRequest } from 'next/server';
import { withPanelSession } from '@/lib/auth/panel-session';
import { apiFetch } from '@/lib/api-client';
import { langOf } from '@/lib/route';

export async function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) =>
    apiFetch('/v1/admin/refunds/stuck', { token, lang: langOf(req) }),
  );
}
