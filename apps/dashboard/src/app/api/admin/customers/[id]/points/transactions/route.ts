import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { pointsBackend } from '@/features/points/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// A customer's points history, newest first (QA U-13).
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const cursor = req.nextUrl.searchParams.get('cursor')?.slice(0, 200) || undefined;
  return withPanelSession(req, 'admin', (token) => pointsBackend().transactions(token, langOf(req), id, cursor));
}
