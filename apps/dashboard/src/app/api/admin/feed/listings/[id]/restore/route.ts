import { NextResponse, type NextRequest } from 'next/server';
import { IdSchema } from '@/features/catalog/schema';
import { feedBackend } from '@/features/feed/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// «استعادة»: back to active, or expired when past expiresAt; answers the detail.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  return withPanelSession(req, 'admin', (token) => feedBackend().restoreListing(token, langOf(req), id));
}
