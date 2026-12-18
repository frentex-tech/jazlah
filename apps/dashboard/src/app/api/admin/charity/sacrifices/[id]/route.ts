import { NextResponse, type NextRequest } from 'next/server';
import { charityBackend } from '@/features/charity/backend';
import { IdSchema } from '@/features/catalog/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// One batch (#180), for its detail and proof pages.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  return withPanelSession(req, 'admin', (token) => charityBackend().get(token, langOf(req), id));
}
