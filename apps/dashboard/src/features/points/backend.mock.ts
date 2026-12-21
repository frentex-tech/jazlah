// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. Every customer
// starts with a seeded history; an admin access token ending in «-limited» is answered PERMISSION_DENIED.
import type { ApiResult } from '@/lib/auth/panel-session';
import type { PointsBackend } from './backend';
import type { Points, PointsTransaction } from './types';

const PAGE = 10;
type State = { history: Map<string, PointsTransaction[]>; keys: Map<string, Points> };
const g = globalThis as { __points?: State };
const state: State = (g.__points ??= { history: new Map(), keys: new Map() });

function seed(): PointsTransaction[] {
  const at = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
  const row = (type: PointsTransaction['type'], points: number, days: number, note: string | null = null, order = false) =>
    ({ id: crypto.randomUUID(), type, points, orderId: order ? crypto.randomUUID() : null, orderNumber: order ? 'JZ-261201-0042' : null, orderAmountHalalas: order ? 24500 : null, note, expiresAt: null, createdAt: at(days) });
  const rows = [row('earn', 245, 40, null, true), row('bonus', 50, 30, 'تقييم طلب'), row('redeem', -100, 10, null, true)];
  let balance = 0;
  return rows.map((r) => ({ ...r, balanceAfterPoints: (balance += r.points) })).reverse(); // newest first
}
const history = (id: string) => {
  let h = state.history.get(id);
  if (!h) state.history.set(id, (h = seed()));
  return h;
};
const pointsOf = (id: string): Points => {
  const balancePoints = history(id)[0]?.balanceAfterPoints ?? 0;
  return {
    balancePoints, balanceValueHalalas: balancePoints * 5, expiringPoints: 0, expiringAt: null,
    tier: { current: 'silver', nextTier: 'gold', pointsToNext: 1000 - 295, earnedPoints12m: 295, nextThreshold: 1000 },
    pointsPerRiyal: 1, halalasPerPoint: 5, minimumRedeemPoints: 100, maxRedeemPercent: 30, bonusActions: [],
  };
};
const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const limited = (token: string) => token.endsWith('-limited');

export const mockPoints: PointsBackend = {
  async get(token, _lang, id) {
    return limited(token) ? denied : { ok: true, data: pointsOf(id) };
  },
  async transactions(token, _lang, id, cursor) {
    if (limited(token)) return denied;
    const start = cursor ? Number(cursor) : 0;
    return { ok: true, data: { items: history(id).slice(start, start + PAGE), nextCursor: start + PAGE < history(id).length ? String(start + PAGE) : null } };
  },
  async adjust(token, _lang, id, key, body): Promise<ApiResult<Points>> {
    if (limited(token)) return denied;
    const seen = state.keys.get(key);
    if (seen) return { ok: true, data: seen };
    const balance = pointsOf(id).balancePoints;
    if (body.type === 'debit' && body.points > balance) return { ok: false, code: 'POINTS_INSUFFICIENT', status: 409, details: { balancePoints: balance } };
    const points = body.type === 'credit' ? body.points : -body.points;
    history(id).unshift({ id: crypto.randomUUID(), type: `admin_${body.type}`, points, balanceAfterPoints: balance + points, orderId: null, orderNumber: null, orderAmountHalalas: null, note: body.reason, expiresAt: null, createdAt: new Date().toISOString() });
    const next = pointsOf(id);
    state.keys.set(key, next);
    return { ok: true, data: next };
  },
};
