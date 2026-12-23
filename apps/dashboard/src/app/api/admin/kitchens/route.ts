import type { NextRequest } from 'next/server';
import { kitchensBackend } from '@/features/kitchens/backend';
import { KitchenQuerySchema, KitchenSchema } from '@/features/kitchens/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «المطابخ» (KIT-DSH-1): the kitchens, sorted by name (contract §5.2).
export function GET(req: NextRequest) {
  const parsed = KitchenQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? kitchensBackend().list(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}

// «إضافة مطبخ».
export async function POST(req: NextRequest) {
  const body = KitchenSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? kitchensBackend().create(token, langOf(req), body.data) : invalidBody(body.error)));
}
