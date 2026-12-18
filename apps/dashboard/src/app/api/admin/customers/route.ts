import type { NextRequest } from 'next/server';
import { queryOf } from '@/features/admin-vendors/schema';
import { customersBackend } from '@/features/customers/backend';
import { CustomerQuerySchema } from '@/features/customers/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «العملاء» (ADM-DSH-2): newest first, by status and a search by name or mobile.
export function GET(req: NextRequest) {
  const parsed = CustomerQuerySchema.safeParse(queryOf(req.nextUrl));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? customersBackend().list(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
