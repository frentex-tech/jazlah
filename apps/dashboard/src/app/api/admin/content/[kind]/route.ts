import { NextResponse, type NextRequest } from 'next/server';
import { contentBackend } from '@/features/content/backend';
import { BannerSchema, PopupSchema } from '@/features/content/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

type Ctx = { params: Promise<{ kind: string }> };
const notFound = () => NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });

// The home banners or the app pop-ups (CMS-DSH-1): every one, or a new one.
export async function GET(req: NextRequest, { params }: Ctx) {
  const { kind } = await params;
  if (kind === 'banners') return withPanelSession(req, 'admin', (token) => contentBackend().banners(token, langOf(req)));
  if (kind === 'popups') return withPanelSession(req, 'admin', (token) => contentBackend().popups(token, langOf(req)));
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
