import { NextResponse, type NextRequest } from 'next/server';
import { IdSchema } from '@/features/catalog/schema';
import { kitchensBackend } from '@/features/kitchens/backend';
import { KitchenPatchSchema } from '@/features/kitchens/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// One kitchen (contract §5.2): its edit page.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  return withPanelSession(req, 'admin', (token) => kitchensBackend().get(token, langOf(req), id));
}

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const body = KitchenPatchSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? kitchensBackend().update(token, langOf(req), id, body.data) : invalidBody(body.error)));
}
