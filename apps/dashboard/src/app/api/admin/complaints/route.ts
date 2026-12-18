import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { complaintsBackend } from '@/features/complaints/backend';
import { COMPLAINT_STATUSES } from '@/features/complaints/types';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const QuerySchema = z.object({
  status: z.enum(COMPLAINT_STATUSES).optional(),
  vendorId: z.uuid().optional(),
  from: z.iso.date().optional(),
  q: z.string().trim().max(64).optional(),
  cursor: z.string().max(200).optional(),
});

// The complaints queue (CAN-DSH-1): newest first, with the page's filters.
export function GET(req: NextRequest) {
  const parsed = QuerySchema.safeParse(Object.fromEntries(req.nextUrl.searchParams));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? complaintsBackend().list(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
