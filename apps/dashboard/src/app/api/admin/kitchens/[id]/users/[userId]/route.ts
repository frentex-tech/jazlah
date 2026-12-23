import { NextResponse, type NextRequest } from 'next/server';
import { IdSchema } from '@/features/catalog/schema';
import { kitchensBackend } from '@/features/kitchens/backend';
import { KitchenUserPatchSchema } from '@/features/kitchens/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// Activate or deactivate a kitchen user (contract §5.3); deactivating ends their kitchen sessions.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string; userId: string }> }) {
  const { id, userId } = await params;
  if (!IdSchema.safeParse(id).success || !IdSchema.safeParse(userId).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const body = KitchenUserPatchSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? kitchensBackend().updateUser(token, langOf(req), id, userId, body.data) : invalidBody(body.error)));
}
