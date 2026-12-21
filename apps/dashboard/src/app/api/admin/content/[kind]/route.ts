import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { contentBackend } from '@/features/content/backend';
import { BannerSchema, PopupSchema } from '@/features/content/schema';
import { TARGET_KINDS } from '@/features/content/types';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

type Ctx = { params: Promise<{ kind: string }> };
const notFound = () => NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });

// The home banners or the app pop-ups (CMS-DSH-1): every one, or a new one.
export async function GET(req: NextRequest, { params }: Ctx) {
  const { kind } = await params;
  if (kind === 'banners') return withPanelSession(req, 'admin', (token) => contentBackend().banners(token, langOf(req)));
  if (kind === 'popups') return withPanelSession(req, 'admin', (token) => contentBackend().popups(token, langOf(req)));
  if (kind === 'link-targets') {
    // The link picker (F-3): `type` one of the target kinds, `q` the name search (1 to 100 characters).
    const sp = req.nextUrl.searchParams;
    const type = TARGET_KINDS.find((k) => k === sp.get('type'));
    if (!type) return NextResponse.json({ code: 'VALIDATION_FAILED', details: [{ field: 'type', constraints: ['isIn'] }] }, { status: 400 });
    const q = sp.get('q')?.trim().slice(0, 100) || undefined;
    // `ids`: the names of saved links (1 to 50 ids), whatever their state now (QA G-1).
    const ids = sp.get('ids')?.split(',');
    if (ids && (ids.length > 50 || !ids.every((id) => z.uuid().safeParse(id).success))) return NextResponse.json({ code: 'VALIDATION_FAILED', details: [{ field: 'ids', constraints: ['isUuid'] }] }, { status: 400 });
    return withPanelSession(req, 'admin', (token) => contentBackend().linkTargets(token, langOf(req), type, q, ids));
  }
  return notFound();
}

export async function POST(req: NextRequest, { params }: Ctx) {
  const { kind } = await params;
  const body = await req.json().catch(() => null);
  if (kind === 'banners') {
    const p = BannerSchema.safeParse(body);
    return withPanelSession(req, 'admin', async (token) => (p.success ? contentBackend().createBanner(token, langOf(req), p.data) : invalidBody(p.error)));
  }
  if (kind === 'popups') {
    const p = PopupSchema.safeParse(body);
    return withPanelSession(req, 'admin', async (token) => (p.success ? contentBackend().createPopup(token, langOf(req), p.data) : invalidBody(p.error)));
  }
  return notFound();
}
