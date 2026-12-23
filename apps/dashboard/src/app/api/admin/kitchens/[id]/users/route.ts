import { NextResponse, type NextRequest } from 'next/server';
import { IdSchema } from '@/features/catalog/schema';
import { kitchensBackend } from '@/features/kitchens/backend';
import { KitchenUserSchema } from '@/features/kitchens/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// A kitchen's users (contract §5.3): not paged.
export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  return withPanelSession(req, 'admin', (token) => kitchensBackend().users(token, langOf(req), id));
}

// «إضافة مستخدم»: by phone; they sign in with the staff OTP on /login?panel=kitchen.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const body = KitchenUserSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? kitchensBackend().addUser(token, langOf(req), id, body.data) : invalidBody(body.error)));
}
