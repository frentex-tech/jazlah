import type { NextRequest } from 'next/server';
import { cookingBackend } from '@/features/cooking/backend';
import { JobQuerySchema } from '@/features/cooking/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «مهام الطبخ» (KIT-DSH-1 #128): a Riyadh day's cooking jobs, by delivery time.
export function GET(req: NextRequest) {
  const parsed = JobQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? cookingBackend().list(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
