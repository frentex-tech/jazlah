import { NextResponse, type NextRequest } from 'next/server';
import { mockBackends } from '@/lib/mock-backends';
import { isSameOriginJson } from '@/lib/auth/request';
import { PANELS_COOKIE, parseSessions, refreshCookie } from '@/lib/session';

// Puts the cooking mock back to its seed, so a reschedule spec never starts from jobs an earlier test or attempt moved.
// Mocks only (test builds with DASHBOARD_API_MOCK=1): 404 otherwise, and a production build has no mock code at all.
// Like /api/mock-orders it wants our own pages (same-origin JSON) and a live admin session.
export async function POST(req: NextRequest) {
  const mocks = mockBackends();
  if (!mocks) return new NextResponse(null, { status: 404 });
  if (!isSameOriginJson(req)) return NextResponse.json({ code: 'FORBIDDEN' }, { status: 403 });
  if (!parseSessions(req.cookies.get(PANELS_COOKIE)?.value).includes('admin') || !req.cookies.has(refreshCookie('admin'))) return NextResponse.json({ code: 'UNAUTHORIZED' }, { status: 401 });
  mocks.resetCooking();
  return new NextResponse(null, { status: 204 });
}
