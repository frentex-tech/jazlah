import type { NextRequest } from 'next/server';
import { charityBackend } from '@/features/charity/backend';
import { ReportQuerySchema } from '@/features/charity/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// Sahm Al-Khair totals for a period (FR-CHR-03): the figures above the batches.
export function GET(req: NextRequest) {
  const parsed = ReportQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? charityBackend().report(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
