import { NextResponse, type NextRequest } from 'next/server';
import { contentBackend } from '@/features/content/backend';
import { PageSchema, SlugSchema } from '@/features/content/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// Write a static page in both languages (markdown); the API counts the version.
export async function PUT(req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const slug = SlugSchema.safeParse((await params).slug);
  if (!slug.success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const p = PageSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (p.success ? contentBackend().putPage(token, langOf(req), slug.data, p.data) : invalidBody(p.error)));
}
