import { NextResponse, type NextRequest } from 'next/server';
import { IdSchema } from '@/features/catalog/schema';
import { kitchenBoardBackend } from '@/features/kitchen-board/backend';
import { ActionSchema } from '@/features/kitchen-board/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// The task sheet's actions (410:39291, §3): received, cooking, start, ready, request-courier. Each answers the job.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await params;
  const parsed = ActionSchema.safeParse(action);
  if (!IdSchema.safeParse(id).success || !parsed.success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  return withPanelSession(req, 'kitchen', (token) => kitchenBoardBackend().act(token, langOf(req), id, parsed.data));
}
