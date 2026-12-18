import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { staffBackend } from '@/features/staff/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// One audit entry with what it changed (before and after).
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  return withPanelSession(req, 'admin', (token) => staffBackend().auditEntry(token, langOf(req), id));
}
