import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { complaintsBackend } from '@/features/complaints/backend';
import { PRIORITIES } from '@/features/complaints/types';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const notFound = () => NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
const PatchSchema = z.strictObject({ priority: z.enum(PRIORITIES) });

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return notFound();
  return withPanelSession(req, 'admin', (token) => complaintsBackend().get(token, langOf(req), id));
}

/** Escalating: `{ priority: 'urgent' }`. */
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return notFound();
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? complaintsBackend().setPriority(token, langOf(req), id, parsed.data.priority) : invalidBody(parsed.error)));
}
