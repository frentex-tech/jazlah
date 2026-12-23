// Kitchens, dishes and kitchen users for the admin (KIT-DSH-1, #128) behind one interface: the API (KIT-API-1/2,
// docs/contracts/v11-part3/kitchens.md §5.1–§5.3, §5.7) or the in-memory mock with the same shapes (DASHBOARD_API_MOCK=1).
// The generated schema has no kitchen paths yet, so every API method answers NOT_IMPLEMENTED: the pages show «قريبًا».
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type { CookingSummary, Dish, DishBody, DishPage, Kitchen, KitchenBody, KitchenPage, KitchenStatus, KitchenUser, KitchenUserList } from './contract.tmp';

export interface KitchensBackend {
  /** Sorted by name. */
  list(token: string, lang: string, query: { status?: KitchenStatus; cursor?: string; limit?: number }): Promise<ApiResult<KitchenPage>>;
  get(token: string, lang: string, id: string): Promise<ApiResult<Kitchen>>;
  /** KITCHEN_NAME_TAKEN (409, details.field ar|en); NOT_FOUND (404) for an unknown zone or dish, with details.field. */
  create(token: string, lang: string, body: KitchenBody): Promise<ApiResult<Kitchen>>;
  update(token: string, lang: string, id: string, patch: Partial<KitchenBody>): Promise<ApiResult<Kitchen>>;
  users(token: string, lang: string, id: string): Promise<ApiResult<KitchenUserList>>;
  /** KITCHEN_ACCESS_ALREADY_HELD (another kitchen) or STAFF_ALREADY_EXISTS (this kitchen), both 409. */
  addUser(token: string, lang: string, id: string, body: { name: string; phone: string }): Promise<ApiResult<KitchenUser>>;
  /** Deactivating ends the user's kitchen sessions. */
  updateUser(token: string, lang: string, id: string, userId: string, body: { isActive: boolean }): Promise<ApiResult<KitchenUser>>;
  /** Sorted by name. */
  dishes(token: string, lang: string, query: { isActive?: boolean; cursor?: string; limit?: number }): Promise<ApiResult<DishPage>>;
  dish(token: string, lang: string, id: string): Promise<ApiResult<Dish>>;
  /** DISH_NAME_TAKEN (409, details.field ar|en). */
  createDish(token: string, lang: string, body: DishBody): Promise<ApiResult<Dish>>;
  updateDish(token: string, lang: string, id: string, patch: Partial<DishBody>): Promise<ApiResult<Dish>>;
  /** Today's cooking jobs for the «مهام الطبخ اليوم» card (§5.7 summary, its defaults). */
  cookingSummary(token: string, lang: string): Promise<ApiResult<CookingSummary>>;
}

// KIT-DSH-1: generated client after #126/#127 openapi; each method then calls `apiCall(api.<VERB>(path, …))` as charity does.
const notYet = async () => ({ ok: false, code: 'NOT_IMPLEMENTED', status: 501 }) as const;

function apiBackend(): KitchensBackend {
  return {
    list: notYet, // GET /v1/admin/kitchens?status&cursor&limit
    get: notYet, // GET /v1/admin/kitchens/{id}
    create: notYet, // POST /v1/admin/kitchens
    update: notYet, // PATCH /v1/admin/kitchens/{id}
    users: notYet, // GET /v1/admin/kitchens/{id}/users
    addUser: notYet, // POST /v1/admin/kitchens/{id}/users
    updateUser: notYet, // PATCH /v1/admin/kitchens/{id}/users/{userId}
    dishes: notYet, // GET /v1/admin/dishes?isActive&cursor&limit
    dish: notYet, // GET /v1/admin/dishes/{id}
    createDish: notYet, // POST /v1/admin/dishes
    updateDish: notYet, // PATCH /v1/admin/dishes/{id}
    cookingSummary: notYet, // GET /v1/admin/cooking-jobs/summary
  };
}

export function kitchensBackend(): KitchensBackend {
  return mockBackends()?.kitchens ?? apiBackend();
}
