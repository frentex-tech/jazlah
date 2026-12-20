import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { queryOf } from '@/features/admin-vendors/schema';
import { financeBackend } from '@/features/finance/backend';
import { EntriesQuerySchema } from '@/features/finance/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// A store's ledger (the drill-down of «الأرصدة»), newest first, by range (cursor).
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const parsed = EntriesQuerySchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? financeBackend().ledger(token, langOf(req), id, parsed.data) : invalidBody(parsed.error)));
}
