import { NextResponse, type NextRequest } from 'next/server';
import { IdSchema } from '@/features/catalog/schema';
import { visitsBackend } from '@/features/visits/backend';
import { CancelAnimalSchema } from '@/features/visits/route-schemas';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// The vendor cancels a reserved or deposit-paid animal with a note the customer sees (animals.md §4.1).
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const body = CancelAnimalSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'vendor', async (token) => (body.success ? visitsBackend().cancelAnimal(token, langOf(req), id, body.data.note) : invalidBody(body.error)));
}
