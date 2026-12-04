import type { NextRequest } from 'next/server';
import { orderAction } from '@/features/orders/routes';

export const POST = (req: NextRequest, ctx: Parameters<typeof orderAction>[2]) => orderAction(req, 'vendor', ctx);
