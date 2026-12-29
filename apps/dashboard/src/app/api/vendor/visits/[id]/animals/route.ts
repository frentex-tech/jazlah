import { NextResponse, type NextRequest } from 'next/server';
import { IdSchema } from '@/features/catalog/schema';
import { visitsBackend } from '@/features/visits/backend';
import { RegisterAnimalSchema } from '@/features/visits/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «تسجيل ذبيحة» from a checked-in or completed booking (animals.md §4.1).
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const body = RegisterAnimalSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'vendor', async (token) => (body.success ? visitsBackend().registerAnimal(token, langOf(req), id, body.data) : invalidBody(body.error)));
}
