import type { NextRequest } from 'next/server';
import { kitchensBackend } from '@/features/kitchens/backend';
import { DishQuerySchema, DishSchema } from '@/features/kitchens/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «الأطباق» (KIT-DSH-1): the dishes, sorted by name (contract §5.1).
export function GET(req: NextRequest) {
  const parsed = DishQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? kitchensBackend().dishes(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}

export async function POST(req: NextRequest) {
  const body = DishSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? kitchensBackend().createDish(token, langOf(req), body.data) : invalidBody(body.error)));
}
