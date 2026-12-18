import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { walletBackend } from '@/features/wallet/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// A customer's wallet history, newest first (CAN-DSH-1).
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const cursor = req.nextUrl.searchParams.get('cursor')?.slice(0, 200) || undefined;
  return withPanelSession(req, 'admin', (token) => walletBackend().transactions(token, langOf(req), id, cursor));
}
