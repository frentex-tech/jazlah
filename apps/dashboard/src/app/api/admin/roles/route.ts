import type { NextRequest } from 'next/server';
import { staffBackend } from '@/features/staff/backend';
import { RoleSchema } from '@/features/staff/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// Roles and their permissions (ADM-DSH-1).
export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => staffBackend().roles(token, langOf(req)));
}

export async function POST(req: NextRequest) {
  const parsed = RoleSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? staffBackend().createRole(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
