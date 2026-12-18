import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { staffBackend } from '@/features/staff/backend';
import { RoleSchema } from '@/features/staff/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';


// A role's name or permissions (the matrix sends one per changed role); the owner role cannot change.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const parsed = RoleSchema.partial().safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? staffBackend().updateRole(token, langOf(req), id, parsed.data) : invalidBody(parsed.error)));
}
