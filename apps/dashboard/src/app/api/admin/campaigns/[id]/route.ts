import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { campaignsBackend } from '@/features/campaigns/backend';
import { CampaignPatchSchema } from '@/features/campaigns/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

type Ctx = { params: Promise<{ id: string }> };
const notFound = () => NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });

// One campaign: read it; a draft can be edited (the keys sent) or deleted.
export async function GET(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return notFound();
  return withPanelSession(req, 'admin', (token) => campaignsBackend().get(token, langOf(req), id));
}

export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return notFound();
  const parsed = CampaignPatchSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? campaignsBackend().update(token, langOf(req), id, parsed.data) : invalidBody(parsed.error)));
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return notFound();
  return withPanelSession(req, 'admin', (token) => campaignsBackend().remove(token, langOf(req), id));
}
