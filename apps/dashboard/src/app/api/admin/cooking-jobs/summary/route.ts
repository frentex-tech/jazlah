import type { NextRequest } from 'next/server';
import { cookingBackend } from '@/features/cooking/backend';
import { SummaryQuerySchema } from '@/features/cooking/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «مهام الطبخ»: the day tabs' counts, the selected day's figures and the jobs no kitchen can take.
export function GET(req: NextRequest) {
  const parsed = SummaryQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? cookingBackend().summary(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
