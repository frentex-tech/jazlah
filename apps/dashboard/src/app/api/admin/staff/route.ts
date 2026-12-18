import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { staffBackend } from '@/features/staff/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const InviteSchema = z.strictObject({ name: z.string().trim().min(2).max(80), phone: z.string().regex(/^\+9665\d{8}$/), roleId: z.uuid() });

// Staff accounts (ADM-DSH-1): the list, and inviting one by phone (they sign in with a code, as today).
export function GET(req: NextRequest) {
  const cursor = req.nextUrl.searchParams.get('cursor')?.slice(0, 200) || undefined;
  return withPanelSession(req, 'admin', (token) => staffBackend().list(token, langOf(req), cursor));
}

export async function POST(req: NextRequest) {
  const parsed = InviteSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? staffBackend().invite(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
