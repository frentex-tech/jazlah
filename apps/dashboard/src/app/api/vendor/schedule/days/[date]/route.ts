import { NextResponse, type NextRequest } from 'next/server';
import { isDate } from '@/features/operations/schema';
import { scheduleBackend } from '@/features/vendor-schedule/backend';
import { DaySchema } from '@/features/vendor-schedule/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

export async function PUT(req: NextRequest, { params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!isDate(date)) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const parsed = DaySchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'vendor', async (token) => (parsed.success ? scheduleBackend().setDay(token, langOf(req), date, parsed.data.isOpen) : invalidBody(parsed.error)));
}
