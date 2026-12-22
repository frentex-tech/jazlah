// Finance (FIN-DSH-1) behind one interface: the API (FIN-API-2 `/v1/admin/finance*`, `/v1/admin/payouts*`,
// `/v1/admin/reports/*`, `/v1/vendor/earnings*`, `/v1/vendor/payouts`), or the in-memory mock with the same shapes.
// Every route is behind `features.finance`; the admin ones need the `finance` permission, the vendor ones the owner.
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { Balance, BalancePage, CodReport, Earnings, EntryPage, FinanceSettings, MarkPaid, Payout, PayoutPage, Range, SalesReport, Summary, UpdateFinanceSettings, VatReport } from './types';

type Q<T> = Partial<Range> & T;
type R<T> = Range & T;
export interface FinanceBackend {
  summary(token: string, lang: string, q: Range): Promise<ApiResult<Summary>>;
  balances(token: string, lang: string, q: { status?: Balance['status']; cursor?: string }): Promise<ApiResult<BalancePage>>;
  ledger(token: string, lang: string, vendorId: string, q: Q<{ cursor?: string }>): Promise<ApiResult<EntryPage>>;
  payouts(token: string, lang: string, q: { status?: Payout['status']; vendorId?: string; cursor?: string }): Promise<ApiResult<PayoutPage>>;
  /** Scheduled payouts only (409 otherwise). */
  markPaid(token: string, lang: string, id: string, body: MarkPaid): Promise<ApiResult<Payout>>;
  sales(token: string, lang: string, q: R<{ groupBy: 'day' | 'vendor' }>): Promise<ApiResult<SalesReport>>;
  vat(token: string, lang: string, q: Range): Promise<ApiResult<VatReport>>;
  cod(token: string, lang: string, q: Range): Promise<ApiResult<CodReport>>;
  earnings(token: string, lang: string, q: Range): Promise<ApiResult<Earnings>>;
  entries(token: string, lang: string, q: Q<{ cursor?: string }>): Promise<ApiResult<EntryPage>>;
  vendorPayouts(token: string, lang: string, q: { cursor?: string }): Promise<ApiResult<PayoutPage>>;
  settings(token: string, lang: string): Promise<ApiResult<FinanceSettings>>;
  updateSettings(token: string, lang: string, body: UpdateFinanceSettings): Promise<ApiResult<FinanceSettings>>;
}

function apiBackend(): FinanceBackend {
  const api = apiClient();
  return {
    summary: (token, lang, query) => call(api.GET('/v1/admin/finance/summary', { params: { query }, headers: headers(token, lang) })),
    balances: (token, lang, query) => call(api.GET('/v1/admin/finance/balances', { params: { query }, headers: headers(token, lang) })),
    ledger: (token, lang, id, query) => call(api.GET('/v1/admin/finance/vendors/{id}/entries', { params: { path: { id }, query }, headers: headers(token, lang) })),
    payouts: (token, lang, query) => call(api.GET('/v1/admin/payouts', { params: { query }, headers: headers(token, lang) })),
    markPaid: (token, lang, id, body) => call(api.POST('/v1/admin/payouts/{id}/mark-paid', { params: { path: { id } }, body, headers: headers(token, lang) })),
    sales: (token, lang, query) => call(api.GET('/v1/admin/reports/sales', { params: { query }, headers: headers(token, lang) })),
    vat: (token, lang, query) => call(api.GET('/v1/admin/reports/vat', { params: { query }, headers: headers(token, lang) })),
    cod: (token, lang, query) => call(api.GET('/v1/admin/reports/cod', { params: { query }, headers: headers(token, lang) })),
    earnings: (token, lang, query) => call(api.GET('/v1/vendor/earnings', { params: { query }, headers: headers(token, lang) })),
    entries: (token, lang, query) => call(api.GET('/v1/vendor/earnings/entries', { params: { query }, headers: headers(token, lang) })),
    vendorPayouts: (token, lang, query) => call(api.GET('/v1/vendor/payouts', { params: { query }, headers: headers(token, lang) })),
    settings: (token, lang) => call(api.GET('/v1/admin/finance/settings', { headers: headers(token, lang) })),
    updateSettings: (token, lang, body) => call(api.PUT('/v1/admin/finance/settings', { body, headers: headers(token, lang) })),
  };
}

export function financeBackend(): FinanceBackend {
  return mockBackends()?.finance ?? apiBackend();
}

/**
 * The vendor finance routes answer FORBIDDEN to a store member without the finance permission. The panel routes end
 * the session on FORBIDDEN (a wrong token), so it is passed on as PERMISSION_DENIED: the page shows «لمالك المتجر فقط».
 */
export async function ownerOnly<T>(result: Promise<ApiResult<T>>): Promise<ApiResult<T>> {
  const r = await result;
  return !r.ok && r.code === 'FORBIDDEN' ? { ...r, code: 'PERMISSION_DENIED' } : r;
}
