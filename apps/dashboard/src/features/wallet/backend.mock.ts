// The in-process mock of backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. Every customer
// starts with a seeded history; an admin access token ending in «-limited» is answered PERMISSION_DENIED.
import type { ApiResult } from '@/lib/auth/panel-session';
import type { WalletBackend } from './backend';
import type { Wallet, WalletTransaction } from './types';

const PAGE = 10;
type State = { wallets: Map<string, WalletTransaction[]>; keys: Map<string, Wallet> };
const g = globalThis as { __wallet?: State };
const state: State = (g.__wallet ??= { wallets: new Map(), keys: new Map() });

function seed(): WalletTransaction[] {
  const at = (days: number) => new Date(Date.now() - days * 86_400_000).toISOString();
  const rows: Omit<WalletTransaction, 'balanceAfterHalalas'>[] = [
    { id: crypto.randomUUID(), kind: 'admin_credit', amountHalalas: 5000, orderId: null, note: 'تعويض عن تأخير التوصيل', createdAt: at(30) },
    { id: crypto.randomUUID(), kind: 'order_refund', amountHalalas: 24500, orderId: crypto.randomUUID(), note: null, createdAt: at(12) },
    { id: crypto.randomUUID(), kind: 'order_payment', amountHalalas: -13200, orderId: crypto.randomUUID(), note: null, createdAt: at(4) },
  ];
  let balance = 0;
  return rows.map((r) => ({ ...r, balanceAfterHalalas: (balance += r.amountHalalas) })).reverse(); // newest first
}

const history = (id: string) => {
  let h = state.wallets.get(id);
  if (!h) state.wallets.set(id, (h = seed()));
  return h;
};
const balanceOf = (id: string) => history(id)[0]?.balanceAfterHalalas ?? 0;
const denied = { ok: false, code: 'PERMISSION_DENIED', status: 403 } as const;
const limited = (token: string) => token.endsWith('-limited');

export const mockWallet: WalletBackend = {
  async get(token, _lang, id) {
    return limited(token) ? denied : { ok: true, data: { balanceHalalas: balanceOf(id) } };
  },
  async transactions(token, _lang, id, cursor) {
    if (limited(token)) return denied;
    const start = cursor ? Number(cursor) : 0;
    const items = history(id).slice(start, start + PAGE);
    return { ok: true, data: { items, nextCursor: start + PAGE < history(id).length ? String(start + PAGE) : null } };
  },
  async adjust(token, _lang, id, key, body): Promise<ApiResult<Wallet>> {
    if (limited(token)) return denied;
    const seen = state.keys.get(key);
    if (seen) return { ok: true, data: seen };
    const balance = balanceOf(id);
    if (body.type === 'debit' && body.amountHalalas > balance) return { ok: false, code: 'WALLET_INSUFFICIENT', status: 409, details: { balanceHalalas: balance } };
    const amount = body.type === 'credit' ? body.amountHalalas : -body.amountHalalas;
    history(id).unshift({ id: crypto.randomUUID(), kind: `admin_${body.type}`, amountHalalas: amount, balanceAfterHalalas: balance + amount, orderId: null, note: body.reason, createdAt: new Date().toISOString() });
    const wallet = { balanceHalalas: balance + amount };
    state.keys.set(key, wallet);
    return { ok: true, data: wallet };
  },
};
