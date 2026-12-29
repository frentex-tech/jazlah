import { NextResponse, type NextRequest } from 'next/server';
import { IdSchema } from '@/features/catalog/schema';
import { visitSettingsBackend } from '@/features/admin-visits/settings-backend';
import { VendorVisitsSchema } from '@/features/admin-visits/settings-schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// A vendor's visits switch, fee and farm (visits.md §5.4 PUT /v1/admin/vendors/:id/visits): only visitsEnabled required.
export async function PUT(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const body = VendorVisitsSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? visitSettingsBackend().updateVendor(token, langOf(req), id, body.data) : invalidBody(body.error)));
}
