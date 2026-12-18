import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { staffBackend } from '@/features/staff/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const PatchSchema = z.strictObject({ roleId: z.uuid().optional(), isActive: z.boolean().optional() });

// A staff member's role, or deactivating and reactivating them.
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? staffBackend().update(token, langOf(req), id, parsed.data) : invalidBody(parsed.error)));
}
