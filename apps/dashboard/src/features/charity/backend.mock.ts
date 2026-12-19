// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. Seeded batches
// 121 (executed) to 125 (open), with paid contributions; an admin access token ending in «-limited» is answered
// PERMISSION_DENIED. Proof must be confirmed uploads with purpose `charity.proof` (the shared mock storage).
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockMedia } from '@/features/vendor-onboarding/backend.mock';
import type { CharityBackend } from './backend';
import type { CharitySettings, Contribution, Sacrifice } from './types';

const PAGE = 10;
const NAMES = ['عبدالله السهلي', 'هند القرني', 'فهد العتيبي', 'نورة الشهري', 'سلمان الدوسري', null, 'ريم الحربي'];
type State = { sacrifices: Sacrifice[]; contributions: Map<string, Contribution[]>; settings: CharitySettings };
const g = globalThis as { __charity?: State };

function seed(): State {
  const at = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
  const batch = (number: number, animal: Sacrifice['animal'], soldShares: number, days: number, executed = false): Sacrifice => ({
    id: `c4a71700-0000-4000-8000-${String(number).padStart(12, '0')}`, number, animal, status: executed ? 'executed' : soldShares === 7 ? 'full' : 'open',
    totalShares: 7, remainingShares: 7 - soldShares, maxSharesPerContribution: 7, priceHalalasPerShare: animal === 'cow' ? 45_000 : 85_000,
    executedAt: executed ? at(days - 3) : null, slaughteredAt: null, distributionArea: null, familiesServed: null, proof: executed ? [{ kind: 'photo', url: '/logo-jazla-on-light.svg' }] : [], createdAt: at(days),
  });
  const sacrifices = [batch(125, 'cow', 2, 1), batch(124, 'camel', 5, 3), batch(123, 'camel', 7, 6), batch(122, 'camel', 7, 9), batch(121, 'camel', 7, 14, true)];
  const contributions = new Map(sacrifices.map((s): [string, Contribution[]] => {
    const rows: Contribution[] = [];
    for (let i = 0; i < 7 - s.remainingShares; i++) {
      const name = NAMES[i % NAMES.length]!;
      const onBehalf = i % 3 === 1;
      rows.push({
        id: crypto.randomUUID(), customerId: `c4a71700-1111-4111-8111-${String(i).padStart(12, '0')}`, customerName: name, shares: 1,
        amountHalalas: s.priceHalalasPerShare, intention: onBehalf ? 'on_behalf' : 'self', onBehalfOf: onBehalf ? 'والدي رحمه الله' : null,
        status: 'paid', paidAt: s.createdAt, createdAt: s.createdAt,
      });
    }
    return [s.id, rows.reverse()];
  }));
  return { sacrifices, contributions, settings: { autoOpenNext: true, nextAnimal: 'camel', nextTotalShares: 7, nextPriceHalalasPerShare: 85_000, maxSharesPerContribution: 7 } };
}
const state = (): State => (g.__charity ??= seed());

const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const notFound = { ok: false, code: 'NOT_FOUND', status: 404 } as const;
const limited = (token: string) => token.endsWith('-limited');
const page = <T,>(rows: T[], cursor?: string) => {
  const start = cursor ? Number(cursor) : 0;
  return { items: rows.slice(start, start + PAGE), nextCursor: start + PAGE < rows.length ? String(start + PAGE) : null };
};
const find = (id: string) => state().sacrifices.find((s) => s.id === id);

export const mockCharity: CharityBackend = {
  async list(token, _l, { status, cursor }) {
    if (limited(token)) return denied;
    return { ok: true, data: page(state().sacrifices.filter((s) => !status || s.status === status), cursor) };
  },
  async get(_t, _l, id) {
    const s = find(id);
    return s ? { ok: true, data: s } : notFound;
  },
  async create(token, _l, body) {
    if (limited(token)) return denied;
    const s: Sacrifice = {
      id: crypto.randomUUID(), number: Math.max(0, ...state().sacrifices.map((x) => x.number)) + 1, animal: body.animal, status: 'open',
      totalShares: body.totalShares, remainingShares: body.totalShares, maxSharesPerContribution: 7, priceHalalasPerShare: body.priceHalalasPerShare,
      executedAt: null, slaughteredAt: null, distributionArea: null, familiesServed: null, proof: [], createdAt: new Date().toISOString(),
    };
    state().sacrifices.unshift(s);
    state().contributions.set(s.id, []);
    return { ok: true, data: s };
  },
  async execute(token, _l, id, { proofMediaIds, slaughteredAt = null, distributionArea = null, familiesServed = null }): Promise<ApiResult<Sacrifice>> {
    if (limited(token)) return denied;
    const s = find(id);
    if (!s) return notFound;
    if (s.status !== 'full') return { ok: false, code: 'CHARITY_SACRIFICE_NOT_FULL', status: 409 };
    const proof: Sacrifice['proof'] = [];
    for (const mediaId of proofMediaIds) {
      const m = mockMedia.ready(mediaId);
      if (!m?.url || m.purpose !== 'charity.proof') return { ok: false, code: 'VALIDATION_FAILED', status: 400, details: [{ field: 'proofMediaIds', constraints: ['mediaNotReady'] }] };
      proof.push({ kind: m.contentType.startsWith('video/') ? 'video' : 'photo', url: m.url });
    }
    Object.assign(s, { status: 'executed', executedAt: new Date().toISOString(), proof, slaughteredAt, distributionArea, familiesServed });
    return { ok: true, data: s };
  },
  async contributions(token, _l, id, cursor) {
    if (limited(token)) return denied;
    const rows = state().contributions.get(id);
    return rows ? { ok: true, data: page(rows, cursor) } : notFound;
  },
  async report(token, _l, { from, to }) {
    if (limited(token)) return denied;
    const inPeriod = (iso: string | null) => !!iso && iso.slice(0, 10) >= from && iso.slice(0, 10) <= to; // UTC day: close enough for a mock
    const paid = [...state().contributions.values()].flat().filter((c) => c.status === 'paid' && inPeriod(c.paidAt));
    const all = state().sacrifices;
    return {
      ok: true,
      data: {
        contributionsCount: paid.length,
        sharesSold: paid.reduce((n, c) => n + c.shares, 0),
        amountHalalas: paid.reduce((n, c) => n + c.amountHalalas, 0),
        contributorsCount: new Set(paid.map((c) => c.customerId)).size,
        sacrificesExecuted: all.filter((s) => inPeriod(s.executedAt)).length,
        sacrificesFull: all.filter((s) => s.status === 'full').length,
        sacrificesOpen: all.filter((s) => s.status === 'open').length,
      },
    };
  },
  async settings(token) {
    return limited(token) ? denied : { ok: true, data: state().settings };
  },
  async updateSettings(token, _l, body) {
    if (limited(token)) return denied;
    return { ok: true, data: (state().settings = { ...body }) };
  },
};
