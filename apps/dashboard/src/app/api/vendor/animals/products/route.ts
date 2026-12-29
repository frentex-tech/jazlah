import type { NextRequest } from 'next/server';
import { visitsBackend } from '@/features/visits/backend';
import { withPanelSession } from '@/lib/auth/panel-session';
import { langOf } from '@/lib/route';

// The store's active carcass products with their sizes, for «تسجيل ذبيحة».
export function GET(req: NextRequest) {
  return withPanelSession(req, 'vendor', (token) => visitsBackend().animalProducts(token, langOf(req)));
}
