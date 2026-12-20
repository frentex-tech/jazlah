import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { contentBackend } from '@/features/content/backend';
import { BannerPatchSchema, PopupPatchSchema } from '@/features/content/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

type Ctx = { params: Promise<{ kind: string; id: string }> };
const notFound = () => NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
const known = (kind: string, id: string) => (kind === 'banners' || kind === 'popups') && z.uuid().safeParse(id).success;

// One banner or pop-up: change the fields sent (null clears link and dates), or delete it.
export async function PATCH(req: NextRequest, { params }: Ctx) {
  const { kind, id } = await params;
  if (!known(kind, id)) return notFound();
  const body = await req.json().catch(() => null);
  if (kind === 'banners') {
    const p = BannerPatchSchema.safeParse(body);
    return withPanelSession(req, 'admin', async (token) => (p.success ? contentBackend().updateBanner(token, langOf(req), id, p.data) : invalidBody(p.error)));
  }
  const p = PopupPatchSchema.safeParse(body);
  return withPanelSession(req, 'admin', async (token) => (p.success ? contentBackend().updatePopup(token, langOf(req), id, p.data) : invalidBody(p.error)));
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const { kind, id } = await params;
  if (!known(kind, id)) return notFound();
  return withPanelSession(req, 'admin', (token) => (kind === 'banners' ? contentBackend().deleteBanner(token, langOf(req), id) : contentBackend().deletePopup(token, langOf(req), id)));
}
