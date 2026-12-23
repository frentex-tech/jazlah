import { NextResponse, type NextRequest } from 'next/server';
import { IdSchema } from '@/features/catalog/schema';
import { cookingBackend } from '@/features/cooking/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// «إسناد لمطبخ»: every active or paused kitchen for the job, available first.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  return withPanelSession(req, 'admin', (token) => cookingBackend().candidates(token, langOf(req), id));
}
