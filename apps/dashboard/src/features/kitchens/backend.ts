// Kitchens, dishes and kitchen users for the admin (KIT-DSH-1, #128) behind one interface: the API (KIT-API-1/2,
// docs/contracts/v11-part3/kitchens.md §5.1–§5.4) through the generated client, or the in-memory mock with the same
// shapes (DASHBOARD_API_MOCK=1).
import { apiCall as call, apiClient, apiHeaders as headers } from '@/api/client';
import type { ApiResult } from '@/lib/auth/panel-session';
import { mockBackends } from '@/lib/mock-backends';
import type {
  Dish, DishBody, DishPage, DishPatch, Kitchen, KitchenBody, KitchenPage, KitchenPatch, KitchenStatus, KitchenUser, KitchenUserList, KitchenUserPatch, NewKitchenUser,
  ProductCooking, ProductCookingBody,
} from './schema';

export interface KitchensBackend {
  /** Sorted by name. */
  list(token: string, lang: string, query: { status?: KitchenStatus; cursor?: string; limit?: number }): Promise<ApiResult<KitchenPage>>;
  get(token: string, lang: string, id: string): Promise<ApiResult<Kitchen>>;
  /** KITCHEN_NAME_TAKEN (409, details.field ar|en); NOT_FOUND (404) for an unknown zone or dish, with details.field. */
  create(token: string, lang: string, body: KitchenBody): Promise<ApiResult<Kitchen>>;
  update(token: string, lang: string, id: string, patch: KitchenPatch): Promise<ApiResult<Kitchen>>;
  users(token: string, lang: string, id: string): Promise<ApiResult<KitchenUserList>>;
  /** KITCHEN_ACCESS_ALREADY_HELD (another kitchen) or STAFF_ALREADY_EXISTS (this kitchen), both 409. */
  addUser(token: string, lang: string, id: string, body: NewKitchenUser): Promise<ApiResult<KitchenUser>>;
  /** Deactivating ends the user's kitchen sessions. */
  updateUser(token: string, lang: string, id: string, userId: string, body: KitchenUserPatch): Promise<ApiResult<KitchenUser>>;
  /** Sorted by name. */
  dishes(token: string, lang: string, query: { isActive?: boolean; cursor?: string; limit?: number }): Promise<ApiResult<DishPage>>;
  dish(token: string, lang: string, id: string): Promise<ApiResult<Dish>>;
  /** DISH_NAME_TAKEN (409, details.field ar|en). */
  createDish(token: string, lang: string, body: DishBody): Promise<ApiResult<Dish>>;
  updateDish(token: string, lang: string, id: string, patch: DishPatch): Promise<ApiResult<Dish>>;
  /** §5.4 a platform product's cook options; COOKING_PLATFORM_ONLY (422) off Jazlah's products or on a `cooked` one. */
  productCooking(token: string, lang: string, productId: string): Promise<ApiResult<ProductCooking>>;
  /** The full replace; VALIDATION_FAILED (400) for a dish twice, NOT_FOUND (404) for an unknown product or dish. */
  setProductCooking(token: string, lang: string, productId: string, body: ProductCookingBody): Promise<ApiResult<ProductCooking>>;
}

function apiBackend(): KitchensBackend {
  const api = apiClient();
  const path = (id: string) => ({ path: { id } });
  return {
    list: (token, lang, query) => call(api.GET('/v1/admin/kitchens', { params: { query }, headers: headers(token, lang) })),
    get: (token, lang, id) => call(api.GET('/v1/admin/kitchens/{id}', { params: path(id), headers: headers(token, lang) })),
    create: (token, lang, body) => call(api.POST('/v1/admin/kitchens', { body, headers: headers(token, lang) })),
    update: (token, lang, id, body) => call(api.PATCH('/v1/admin/kitchens/{id}', { params: path(id), body, headers: headers(token, lang) })),
    users: (token, lang, id) => call(api.GET('/v1/admin/kitchens/{id}/users', { params: path(id), headers: headers(token, lang) })),
    addUser: (token, lang, id, body) => call(api.POST('/v1/admin/kitchens/{id}/users', { params: path(id), body, headers: headers(token, lang) })),
    updateUser: (token, lang, id, userId, body) =>
      call(api.PATCH('/v1/admin/kitchens/{id}/users/{userId}', { params: { path: { id, userId } }, body, headers: headers(token, lang) })),
    // The API's `isActive` query is the text 'true' | 'false'.
    dishes: (token, lang, { isActive, ...query }) =>
      call(api.GET('/v1/admin/dishes', { params: { query: { ...query, ...(isActive !== undefined && { isActive: isActive ? 'true' : 'false' }) } }, headers: headers(token, lang) })),
    dish: (token, lang, id) => call(api.GET('/v1/admin/dishes/{id}', { params: path(id), headers: headers(token, lang) })),
    createDish: (token, lang, body) => call(api.POST('/v1/admin/dishes', { body, headers: headers(token, lang) })),
    updateDish: (token, lang, id, body) => call(api.PATCH('/v1/admin/dishes/{id}', { params: path(id), body, headers: headers(token, lang) })),
    productCooking: (token, lang, id) => call(api.GET('/v1/admin/products/{id}/cooking', { params: path(id), headers: headers(token, lang) })),
    setProductCooking: (token, lang, id, body) => call(api.PUT('/v1/admin/products/{id}/cooking', { params: path(id), body, headers: headers(token, lang) })),
  };
}

export function kitchensBackend(): KitchensBackend {
  return mockBackends()?.kitchens ?? apiBackend();
}
