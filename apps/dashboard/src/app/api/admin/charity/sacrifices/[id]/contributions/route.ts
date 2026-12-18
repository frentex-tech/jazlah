import { NextResponse, type NextRequest } from 'next/server';
import { charityBackend } from '@/features/charity/backend';
import { IdSchema } from '@/features/catalog/schema';
import { ContributionQuerySchema } from '@/features/charity/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// A batch's contributions (#180), newest first.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const parsed = ContributionQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) =>
    parsed.success ? charityBackend().contributions(token, langOf(req), id, parsed.data.cursor) : invalidBody(parsed.error),
  );
}
