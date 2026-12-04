import type { NextRequest } from 'next/server';
import { saveFreshness, type IdCtx } from '@/features/orders/routes';

export const PUT = (req: NextRequest, ctx: IdCtx) => saveFreshness(req, 'vendor', ctx);
