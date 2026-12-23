import { NextResponse, type NextRequest } from 'next/server';
import { IdSchema } from '@/features/catalog/schema';
import { cookingBackend } from '@/features/cooking/backend';
import { AssignSchema } from '@/features/cooking/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «إسناد لمطبخ» / «إعادة إسناد»: assigns or reassigns the job to a kitchen.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const body = AssignSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? cookingBackend().assign(token, langOf(req), id, body.data) : invalidBody(body.error)));
}
