import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { walletBackend } from '@/features/wallet/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// A customer's wallet balance (CAN-DSH-1). The API refuses it with FEATURE_DISABLED while `wallet` is off.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  return withPanelSession(req, 'admin', (token) => walletBackend().get(token, langOf(req), id));
}
