import type { NextRequest } from 'next/server';
import { visitsBackend } from '@/features/visits/backend';
import { DayRuleSchema, DaySchemaParam } from '@/features/visits/route-schemas';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

type Ctx = { params: Promise<{ date: string }> };

// Sets or replaces one date's override, today up to the booking horizon (§5.3; the API checks the range).
export async function PUT(req: NextRequest, { params }: Ctx) {
  const date = DaySchemaParam.safeParse(await params);
  const body = DayRuleSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'vendor', async (token) =>
    !date.success ? invalidBody(date.error) : !body.success ? invalidBody(body.error) : visitsBackend().setDate(token, langOf(req), date.data.date, body.data),
  );
}

export async function DELETE(req: NextRequest, { params }: Ctx) {
  const date = DaySchemaParam.safeParse(await params);
  return withPanelSession(req, 'vendor', async (token) => (date.success ? visitsBackend().clearDate(token, langOf(req), date.data.date) : invalidBody(date.error)));
}
