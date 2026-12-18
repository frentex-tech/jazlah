import type { NextRequest } from 'next/server';
import { queryOf } from '@/features/admin-vendors/schema';
import { ordersBackend } from '@/features/orders/backend';
import { ExportQuerySchema } from '@/features/orders/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// The orders «تصدير» (ADM-DSH-2): the API's CSV text ({fileName, content}); the page saves it as a file.
export function GET(req: NextRequest) {
  const parsed = ExportQuerySchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? ordersBackend().exportCsv(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
