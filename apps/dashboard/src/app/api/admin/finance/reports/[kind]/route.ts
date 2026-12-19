import { NextResponse, type NextRequest } from 'next/server';
import { queryOf } from '@/features/admin-vendors/schema';
import { financeBackend } from '@/features/finance/backend';
import { RangeSchema, SalesQuerySchema } from '@/features/finance/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// The finance reports of a range: sales (by day or store), output VAT, cash on delivery.
export async function GET(req: NextRequest, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  if (kind !== 'sales' && kind !== 'vat' && kind !== 'cod') return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const query = queryOf(req.nextUrl);
  if (kind === 'sales') {
    const parsed = SalesQuerySchema.safeParse(query);
    return withPanelSession(req, 'admin', async (token) => (parsed.success ? financeBackend().sales(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
  }
  const parsed = RangeSchema.safeParse(query);
  if (kind === 'vat') return withPanelSession(req, 'admin', async (token) => (parsed.success ? financeBackend().vat(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? financeBackend().cod(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
