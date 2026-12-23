import { NextResponse, type NextRequest } from 'next/server';
import { queryOf } from '@/features/admin-vendors/schema';
import { adhaBackend } from '@/features/adha/backend';
import { DateSchema, ExportQuerySchema } from '@/features/adha/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// A day's slaughter list (#132): the API's CSV text ({fileName, content}); the page saves it as a file.
export async function GET(req: NextRequest, { params }: { params: Promise<{ date: string }> }) {
  const { date } = await params;
  if (!DateSchema.safeParse(date).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const parsed = ExportQuerySchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? adhaBackend().exportDay(token, langOf(req), date, parsed.data) : invalidBody(parsed.error)));
}
