import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { pointsBackend } from '@/features/points/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// A customer's points, value and tier (QA U-13).
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  return withPanelSession(req, 'admin', (token) => pointsBackend().get(token, langOf(req), id));
}
