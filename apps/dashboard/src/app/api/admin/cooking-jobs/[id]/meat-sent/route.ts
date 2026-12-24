import { NextResponse, type NextRequest } from 'next/server';
import { IdSchema } from '@/features/catalog/schema';
import { cookingBackend } from '@/features/cooking/backend';
import { MeatSentSchema } from '@/features/cooking/schema';
import { withPanelSession } from '@/lib/auth/panel-session';
import { invalidBody, langOf } from '@/lib/route';

// «تم إرسال اللحم»: the meat left Jazlah for the kitchen, with Jazlah's driver.
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!IdSchema.safeParse(id).success) return NextResponse.json({ code: 'NOT_FOUND' }, { status: 404 });
  const body = MeatSentSchema.safeParse(await req.json().catch(() => null));
  return withPanelSession(req, 'admin', async (token) => (body.success ? cookingBackend().meatSent(token, langOf(req), id, body.data) : invalidBody(body.error)));
}
