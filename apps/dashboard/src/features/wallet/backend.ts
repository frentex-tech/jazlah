// A customer's wallet for the admin (CAN-DSH-1) behind one interface: the API through the generated client (WAL-API-1
// `/v1/admin/customers/{id}/wallet*`), or the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { Adjustment, Wallet, WalletPage } from './types';

export interface WalletBackend {
  get(token: string, lang: string, customerId: string): Promise<ApiResult<Wallet>>;
  /** Newest first, cursor paging. */
  transactions(token: string, lang: string, customerId: string, cursor?: string): Promise<ApiResult<WalletPage>>;
  /** `key` is the attempt's Idempotency-Key: a retry with it moves nothing again. */
  adjust(token: string, lang: string, customerId: string, key: string, body: Adjustment): Promise<ApiResult<Wallet>>;
}

function apiBackend(): WalletBackend {
  const api = apiClient();
  const path = (id: string) => ({ path: { id } });
  return {
    get: (token, lang, id) => call(api.GET('/v1/admin/customers/{id}/wallet', { params: path(id), headers: headers(token, lang) })),
    // shortcut: the admin history route is agreed but not in openapi.json yet; answers NOT_IMPLEMENTED until JAZ-API-1's
    // contract lands, then call it through the typed client.
    transactions: async () => ({ ok: false, code: 'NOT_IMPLEMENTED', status: 501 }),
    adjust: (token, lang, id, key, body) =>
      call(api.POST('/v1/admin/customers/{id}/wallet/adjustments', { params: { ...path(id), header: { 'Idempotency-Key': key } }, body, headers: headers(token, lang) })),
  };
}

export function walletBackend(): WalletBackend {
  return mockBackends()?.wallet ?? apiBackend();
}
