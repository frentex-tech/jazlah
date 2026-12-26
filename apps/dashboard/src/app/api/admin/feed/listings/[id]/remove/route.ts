import { NextResponse, type NextRequest } from 'next/server';
import { IdSchema } from '@/features/catalog/schema';
import { feedBackend } from '@/features/feed/backend';
import { RemoveSchema } from '@/features/feed/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «إزالة الإعلان»: removes with a reason and runs the cascade; answers the detail.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const body = RemoveSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? feedBackend().removeListing(token, langOf(req), id, body.data) : invalidBody(body.error)));
}
