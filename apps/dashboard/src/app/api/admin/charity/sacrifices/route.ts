import type { NextRequest } from 'next/server';
import { charityBackend } from '@/features/charity/backend';
import { NewSacrificeSchema, SacrificeQuerySchema } from '@/features/charity/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «دفعات سهم الخير» (#180): the batches, newest first, by status.
export function GET(req: NextRequest) {
  const parsed = SacrificeQuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? charityBackend().list(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}

// «فتح دفعة جديدة»: opens a batch by hand.
export async function POST(req: NextRequest) {
  const body = NewSacrificeSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? charityBackend().create(token, langOf(req), body.data) : invalidBody(body.error)));
}
