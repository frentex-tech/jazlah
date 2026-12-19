import type { NextRequest } from 'next/server';
import { contentBackend } from '@/features/content/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// The static pages written so far (terms, privacy, FAQ, about).
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => contentBackend().pages(token, langOf(req)));
}
