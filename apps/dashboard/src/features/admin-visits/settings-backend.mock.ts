// The in-process mock of settings-backend.ts (DASHBOARD_API_MOCK=1): loaded only through lib/mock-backends.ts. Seeded
// from the contract's JSON (contract.mock.ts) plus a suspended partner. Open whatever the `visits` flag (§1). An admin
// access token ending in «-limited», or a staff mock's area-limited one («-orders», «-finance», «-vendors»: no `settings`), is answered
// PERMISSION_DENIED (area `settings`, §5.4). The platform row takes the admin-vendors mock's JAZLA id, so its vendor page links here.
import type { ApiResult } from '@/lib/auth/panel-session';
import { MOCK_PLATFORM } from '@/features/admin-vendors/backend.mock';
import { mapsDirections } from '@/features/orders/format';
import { SETTINGS, VENDORS } from './contract.mock';
import type { VisitSettingsBackend } from './settings-backend';
import type { VendorVisits, VisitSettings, VisitVendor } from './types';

type State = { settings: VisitSettings; vendors: VisitVendor[] };
const g = globalThis as { __visitSettings?: State };
const SUSPENDED: VisitVendor = {
  vendorId: '8b3e4c0a-6d3f-4e5a-9c99-3f4051627282', name: { ar: 'ملحمة النخيل', en: 'Al Nakheel Butchery' }, isPlatform: false, status: 'suspended',
  visitsEnabled: true, visitFeeHalalas: 2500, feeCreditAvailable: false, farm: { latitude: 21.4858, longitude: 39.1925, address: null, instructions: null, phone: null, directionsUrl: mapsDirections({ latitude: 21.4858, longitude: 39.1925 }) }, offered: false,
};
const state = () => (g.__visitSettings ??= { settings: structuredClone(SETTINGS), vendors: structuredClone([...VENDORS, SUSPENDED]).map((v) => (v.isPlatform ? { ...v, vendorId: MOCK_PLATFORM.id } : v)) });

const PAGE = 20;
const ok = <T>(data: T): ApiResult<T> => ({ ok: true, data: structuredClone(data) });
const fail = (lang: string, code: string, status: number, message: [string, string], details?: unknown) => ({ ok: false as const, code, status, details, message: message[lang === 'en' ? 1 : 0] });
const denied = (lang: string) => fail(lang, 'PERMISSION_DENIED', 403, ['ما عندك صلاحية لهالإجراء، كلّم مدير الحساب', 'Your account does not have the permission for this action.'], { permission: 'settings' });
const limited = (token: string) => /-(limited|orders|finance|vendors)$/.test(token);
const view = ({ vendorId, visitsEnabled, visitFeeHalalas, feeCreditAvailable, farm, offered }: VisitVendor): VendorVisits => ({ vendorId, visitsEnabled, visitFeeHalalas, feeCreditAvailable, farm, offered });

export const mockVisitSettings: VisitSettingsBackend = {
  async settings(token, lang) {
    return limited(token) ? denied(lang) : ok(state().settings);
  },
  async updateSettings(token, lang, body) {
    if (limited(token)) return denied(lang);
    return ok((state().settings = structuredClone(body)));
  },
  async vendors(token, lang, { visitsEnabled, cursor }) {
    if (limited(token)) return denied(lang);
    if (cursor !== undefined && !/^\d+$/.test(cursor)) return fail(lang, 'VALIDATION_FAILED', 400, ['البيانات غير صحيحة', 'Invalid input'], [{ field: 'cursor', constraints: ['isPageCursor'] }]);
    const rows = state().vendors
      .filter((v) => visitsEnabled === undefined || v.visitsEnabled === visitsEnabled)
      .sort((a, b) => Number(b.isPlatform) - Number(a.isPlatform) || a.name.ar.localeCompare(b.name.ar, 'ar'));
    const start = Number(cursor ?? 0);
    return ok({ items: rows.slice(start, start + PAGE), nextCursor: start + PAGE < rows.length ? String(start + PAGE) : null });
  },
  async updateVendor(token, lang, id, body) {
    if (limited(token)) return denied(lang);
    const v = state().vendors.find((x) => x.vendorId === id);
    if (!v) return fail(lang, 'NOT_FOUND', 404, ['ما لقينا اللي تدوّر عليه', 'The requested resource was not found.']);
    v.visitsEnabled = body.visitsEnabled;
    if (body.visitFeeHalalas !== undefined) v.visitFeeHalalas = body.visitFeeHalalas;
    if (body.feeCreditAvailable !== undefined) v.feeCreditAvailable = body.feeCreditAvailable;
    if (body.farm !== undefined) v.farm = body.farm && {
      ...body.farm,
      // Left out, they stay; null clears them (§5.3).
      instructions: body.farm.instructions === undefined ? (v.farm?.instructions ?? null) : body.farm.instructions && { ar: body.farm.instructions.ar ?? null, en: body.farm.instructions.en ?? null },
      phone: null,
      directionsUrl: mapsDirections(body.farm),
    };
    v.offered = v.visitsEnabled && v.farm !== null && v.status === 'active';
    return ok(view(v));
  },
};
