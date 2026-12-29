import type { NextRequest } from 'next/server';
import { visitsBackend } from '@/features/visits/backend';
import { DayRuleSchema, WeekdaySchemaParam } from '@/features/visits/route-schemas';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

type Ctx = { params: Promise<{ weekday: string }> };

// Sets or replaces a weekday's override (§5.3).
export async function PUT(req: NextRequest, { params }: Ctx) {
  const weekday = WeekdaySchemaParam.safeParse(await params);
  const body = DayRuleSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'vendor', async (token) =>
    !weekday.success ? invalidBody(weekday.error) : !body.success ? invalidBody(body.error) : visitsBackend().setWeekday(token, langOf(req), weekday.data.weekday, body.data),
  );
}

// The weekday goes back to the admin default.
export async function DELETE(req: NextRequest, { params }: Ctx) {
  const weekday = WeekdaySchemaParam.safeParse(await params);
  return withPanelSession(req, 'vendor', async (token) => (weekday.success ? visitsBackend().clearWeekday(token, langOf(req), weekday.data.weekday) : invalidBody(weekday.error)));
}
