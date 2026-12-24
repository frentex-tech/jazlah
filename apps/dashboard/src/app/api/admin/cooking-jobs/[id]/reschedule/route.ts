import { NextResponse, type NextRequest } from 'next/server';
import { IdSchema } from '@/features/catalog/schema';
import { cookingBackend } from '@/features/cooking/backend';
import { RescheduleSchema } from '@/features/cooking/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «إعادة جدولة»: the days (an Adha job's with their slots) it may move to.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  return withPanelSession(req, 'admin', (token) => cookingBackend().rescheduleDays(token, langOf(req), id));
}

// The job and its order move to another Riyadh day, an Adha job to a slot of it (§5.7).
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const body = RescheduleSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? cookingBackend().reschedule(token, langOf(req), id, body.data) : invalidBody(body.error)));
}
