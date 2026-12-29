import type { NextRequest } from 'next/server';
import { visitSettingsBackend } from '@/features/admin-visits/settings-backend';
import { VisitVendorQuerySchema } from '@/features/admin-visits/settings-schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// The vendors offering farm visits (visits.md §5.4): open whatever the flag (§1), platform first.
export function GET(req: NextRequest) {
  const parsed = VisitVendorQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? visitSettingsBackend().vendors(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
