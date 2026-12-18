// Customers for the admin (ADM-DSH-2) behind one interface: the API through the generated client
// (`/v1/admin/customers*`), or the in-memory mock (DASHBOARD_API_MOCK=1).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { Customer, CustomerPage, CustomerQuery } from './types';

export interface CustomersBackend {
  list(token: string, lang: string, query: CustomerQuery): Promise<ApiResult<CustomerPage>>;
  get(token: string, lang: string, id: string): Promise<ApiResult<Customer>>;
  /** Signing in and ordering are refused while blocked; audited with the reason. */
  block(token: string, lang: string, id: string, reason: string): Promise<ApiResult<Customer>>;
  unblock(token: string, lang: string, id: string): Promise<ApiResult<Customer>>;
}

function apiBackend(): CustomersBackend {
  const api = apiClient();
  const path = (id: string) => ({ path: { id } });
  return {
    list: (token, lang, query) => call(api.GET('/v1/admin/customers', { params: { query }, headers: headers(token, lang) })),
    get: (token, lang, id) => call(api.GET('/v1/admin/customers/{id}', { params: path(id), headers: headers(token, lang) })),
    block: (token, lang, id, reason) => call(api.POST('/v1/admin/customers/{id}/block', { params: path(id), body: { reason }, headers: headers(token, lang) })),
    unblock: (token, lang, id) => call(api.POST('/v1/admin/customers/{id}/unblock', { params: path(id), headers: headers(token, lang) })),
  };
}

export function customersBackend(): CustomersBackend {
  return mockBackends()?.customers ?? apiBackend();
}
