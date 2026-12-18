import type { NextRequest } from 'next/server';
import { z } from 'zod';
import { flagsBackend } from '@/features/flags/backend';
import { FEATURES } from '@/features/flags/types';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

const PatchSchema = z.strictObject(Object.fromEntries(FEATURES.map((f) => [f, z.boolean().optional()])));

export function GET(req: NextRequest) {
  return withPanelSession(req, 'admin', (token) => flagsBackend().get(token, langOf(req)));
}

/** Only the flags sent change. */
export async function PATCH(req: NextRequest) {
  const parsed = PatchSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (parsed.success ? flagsBackend().update(token, langOf(req), parsed.data) : invalidBody(parsed.error)));
}
