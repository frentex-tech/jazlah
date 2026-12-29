import { NextResponse, type NextRequest } from 'next/server';
import { IdSchema } from '@/features/catalog/schema';
import { visitsBackend, type BookingAction } from '@/features/visits/backend';
import { CancelVisitSchema } from '@/features/visits/route-schemas';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const ACTIONS: readonly string[] = ['check-in', 'no-show', 'cancel'] satisfies BookingAction[];

// check-in / no-show / cancel {reason} (§5.3); answers the booking as the next GET.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await params;
  if (!IdSchema.safeParse(id).success || !ACTIONS.includes(action)) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const body = action === 'cancel' ? CancelVisitSchema.safeParse(await req.json().catch(() => null)) : null;
  return withPanelSession(req, 'vendor', async (token) =>
    body && !body.success ? invalidBody(body.error) : visitsBackend().act(token, langOf(req), id, action as BookingAction, body?.data.reason),
  );
}
