import { NextResponse, type NextRequest } from 'next/server';
import { charityBackend } from '@/features/charity/backend';
import { IdSchema } from '@/features/catalog/schema';
import { ExecuteSchema } from '@/features/charity/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «رفع توثيق الدفعة» (#180): records the proof and notifies every contributor.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const body = ExecuteSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) =>
    body.success ? charityBackend().execute(token, langOf(req), id, body.data.proofMediaIds) : invalidBody(body.error),
  );
}
