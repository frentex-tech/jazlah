import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { complaintsBackend } from '@/features/complaints/backend';
import { DESTINATIONS, NOTE_MAX, NOTE_MIN } from '@/features/complaints/types';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const replyToCustomer = z.string().trim().min(NOTE_MIN).max(NOTE_MAX);
const note = z.string().trim().min(1).max(NOTE_MAX).optional(); // internal, not shown to the customer
const SCHEMAS = {
  // A refund needs where it goes; a reply without a refund sends 0 and no destination.
  resolve: z
    .strictObject({ refundHalalas: z.int().min(0).max(10_000_000), destination: z.enum(DESTINATIONS).optional(), replyToCustomer, note })
    .refine((b) => b.refundHalalas === 0 || b.destination, { message: 'destinationRequired', path: ['destination'] }),
  reject: z.strictObject({ replyToCustomer, note }),
  assign: z.strictObject({ staffUserId: z.uuid().nullable() }),
};

// A complaint's decisions (CAN-DSH-1): resolve (refund and reply), reject (reply), assign.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; action: string }> }) {
  const { id, action } = await params;
  if (!z.uuid().safeParse(id).success || !(action in SCHEMAS)) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const body = await req.json().catch(() => null);
  return withPanelSession(req, 'admin', async (token) => {
    const b = complaintsBackend();
    const lang = langOf(req);
    if (action === 'resolve') {
      const p = SCHEMAS.resolve.safeParse(body);
      return p.success ? b.resolve(token, lang, id, p.data) : invalidBody(p.error);
    }
    if (action === 'reject') {
      const p = SCHEMAS.reject.safeParse(body);
      return p.success ? b.reject(token, lang, id, p.data) : invalidBody(p.error);
    }
    const p = SCHEMAS.assign.safeParse(body);
    return p.success ? b.assign(token, lang, id, p.data.staffUserId) : invalidBody(p.error);
  });
}
