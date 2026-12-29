// The «زيارات المزارع» settings form's pure converters (visit-settings.tsx), kept apart so plain node can test them.
import { latinDigits, sarInput } from '../../lib/money.ts';
import { type Day, FARM, FEE, SETTINGS, type Slot, type VendorVisitsBody, type VisitVendor, WEEKDAYS } from './types.ts';

/** A slot as its inputs hold it: the capacity is text until saved. */
export type SlotDraft = { start: string; end: string; capacity: string };
export const toSlotDrafts = (slots: Slot[]): SlotDraft[] => slots.map((s) => ({ ...s, capacity: String(s.capacity) }));
/** «» or «2.5» becomes NaN or 2.5, which `slotsError` refuses as a capacity. */
export const fromSlotDrafts = (slots: SlotDraft[]): Slot[] => slots.map((s) => ({ ...s, capacity: s.capacity.trim() === '' ? NaN : Number(s.capacity) }));

const minutes = (hm: string) => Number(hm.slice(0, 2)) * 60 + Number(hm.slice(3, 5));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
/** A new slot: one hour after the day's last one, with its capacity; empty times when the day has no room left. */
export function nextSlot(slots: SlotDraft[]): SlotDraft {
  const last = slots[slots.length - 1];
  if (!last) return { start: '09:00', end: '12:00', capacity: '20' };
  const from = /^\d{2}:\d{2}$/.test(last.end) ? minutes(last.end) : NaN;
  return from + 60 <= 23 * 60 + 45 ? { start: clock(from), end: clock(from + 60), capacity: last.capacity } : { start: '', end: '', capacity: last.capacity };
}

/** Why customers can't see a vendor now (§3.5 `offered`, §5.4: a suspended vendor is never offered); null when offered. */
export function notOfferedReason(v: Pick<VisitVendor, 'status' | 'visitsEnabled' | 'farm' | 'offered'>): 'suspended' | 'disabled' | 'noFarm' | null {
  if (v.offered) return null;
  if (v.status === 'suspended') return 'suspended';
  if (!v.visitsEnabled) return 'disabled';
  return v.farm ? null : 'noFarm';
}

/** The edit sheet's inputs: the fee in riyals, the farm as text; every farm field empty means no farm. */
export type VendorDraft = { fee: string; feeCredit: boolean; latitude: string; longitude: string; address: string; instructionsAr: string; instructionsEn: string };
export type VendorDraftField = 'fee' | 'latitude' | 'longitude' | 'address' | 'instructionsAr' | 'instructionsEn';
export const toVendorDraft = (v: Pick<VisitVendor, 'visitFeeHalalas' | 'feeCreditAvailable' | 'farm'>): VendorDraft => ({
  fee: sarInput(v.visitFeeHalalas),
  feeCredit: v.feeCreditAvailable,
  latitude: v.farm ? String(v.farm.latitude) : '',
  longitude: v.farm ? String(v.farm.longitude) : '',
  address: v.farm?.address ?? '',
  instructionsAr: v.farm?.instructions?.ar ?? '',
  instructionsEn: v.farm?.instructions?.en ?? '',
});

const decimal = (s: string) => {
  const n = latinDigits(s.trim());
  return /^-?\d+(\.\d+)?$/.test(n) ? Number(n) : NaN;
};
const within = (n: number, [min, max]: readonly [number, number]) => n >= min && n <= max;

/**
 * The PUT body (§5.4, ranges §8) from the sheet, or each refused field. `halalas` reads the riyals (lib/money's
 * halalasOf, passed in so this file stays free of path aliases).
 */
export function readVendorDraft(d: VendorDraft, visitsEnabled: boolean, halalas: (s: string) => number | null):
  { value: VendorVisitsBody; errors?: undefined } | { errors: Partial<Record<VendorDraftField, true>>; value?: undefined } {
  const errors: Partial<Record<VendorDraftField, true>> = {};
  const fee = halalas(d.fee);
  if (fee === null || fee > FEE.max) errors.fee = true;
  const ar = d.instructionsAr.trim();
  const en = d.instructionsEn.trim();
  const noFarm = [d.latitude, d.longitude, d.address, ar, en].every((x) => x.trim() === '');
  const lat = decimal(d.latitude);
  const lng = decimal(d.longitude);
  const address = d.address.trim();
  if (!noFarm) {
    if (!within(lat, FARM.latitude)) errors.latitude = true;
    if (!within(lng, FARM.longitude)) errors.longitude = true;
    if (address && !within(address.length, FARM.address)) errors.address = true;
    if (ar.length > FARM.instructions) errors.instructionsAr = true;
    if (en.length > FARM.instructions) errors.instructionsEn = true;
  }
  if (Object.keys(errors).length) return { errors };
  return { value: { visitsEnabled, visitFeeHalalas: fee!, feeCreditAvailable: d.feeCredit, farm: noFarm ? null : { latitude: lat, longitude: lng, address: address || null, instructions: ar || en ? { ar: ar || null, en: en || null } : null } } };
}

/**
 * A VALIDATION_FAILED's `details.fields` (§5.4) on the template form: the numbers it names, and per weekday the slot
 * index (`defaultSlots.<day>.<i>[.<field>]`) or null for the whole day. Both empty: nothing maps, the caller says so.
 */
export function templateFieldErrors(fields: Record<string, unknown>): { nums: (keyof typeof SETTINGS)[]; slots: Partial<Record<Day, number | null>> } {
  const keys = Object.keys(fields);
  const slots: Partial<Record<Day, number | null>> = {};
  for (const k of keys) {
    const [root, day, index] = k.split('.');
    if (root === 'defaultSlots' && WEEKDAYS.includes(day as Day)) slots[day as Day] = index !== undefined && /^\d+$/.test(index) ? Number(index) : null;
  }
  return { nums: keys.filter((k): k is keyof typeof SETTINGS => k in SETTINGS), slots };
}

const SHEET_FIELDS: Record<string, VendorDraftField[]> = {
  visitFeeHalalas: ['fee'],
  farm: ['latitude'],
  'farm.latitude': ['latitude'],
  'farm.longitude': ['longitude'],
  'farm.address': ['address'],
  'farm.instructions': ['instructionsAr', 'instructionsEn'],
  'farm.instructions.ar': ['instructionsAr'],
  'farm.instructions.en': ['instructionsEn'],
};
/** The same on the vendor sheet: the inputs the server refused; empty when it names none of them. */
export const sheetFieldErrors = (fields: Record<string, unknown>): Partial<Record<VendorDraftField, true>> =>
  Object.fromEntries(Object.keys(fields).flatMap((k) => (SHEET_FIELDS[k] ?? []).map((f) => [f, true])));
