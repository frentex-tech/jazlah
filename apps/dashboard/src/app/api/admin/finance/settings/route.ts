import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { financeBackend } from '@/features/finance/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const UpdateSettingsSchema = z.object({
  defaultCommissionBasisPoints: z.number().int().min(0).max(10_000),
  payoutDay: z.enum(['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']),
  minPayoutHalalas: z.number().int().min(0).optional(),
});

export async function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => financeBackend().settings(token, langOf(req)));
}

export async function PUT(req: NextRequest) {
  const parsed = UpdateSettingsSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) =>
    parsed.success ? financeBackend().updateSettings(token, langOf(req), parsed.data) : invalidBody(parsed.error),
  );
}
