import assert from 'node:assert/strict';
import { fromSlotDrafts, nextSlot, notOfferedReason, readVendorDraft, sheetFieldErrors, templateFieldErrors, toSlotDrafts, toVendorDraft } from './settings-form.ts';
import { slotsError, sortSlots } from './types.ts';

// §3.6 slot rules (the admin template: an empty day is closed by default).
const s = (start: string, end: string, capacity = 20) => ({ start, end, capacity });
assert.equal(slotsError([]), null);
assert.equal(slotsError([s('09:00', '12:00'), s('16:00', '19:00')]), null);
assert.equal(slotsError([s('09:00', '12:00'), s('12:00', '13:00')]), null); // touching is not overlapping
assert.deepEqual(slotsError(Array.from({ length: 9 }, (_, i) => s(`${String(i + 10)}:00`, `${String(i + 10)}:30`))), { index: null, error: 'count' });
assert.equal(slotsError(Array.from({ length: 8 }, (_, i) => s(`${String(i + 10)}:00`, `${String(i + 10)}:30`))), null);
assert.deepEqual(slotsError([s('09:10', '12:00')]), { index: 0, error: 'time' });
assert.deepEqual(slotsError([s('09:00', '24:00')]), { index: 0, error: 'time' });
assert.deepEqual(slotsError([s('12:00', '12:00')]), { index: 0, error: 'order' });
assert.deepEqual(slotsError([s('13:00', '12:00')]), { index: 0, error: 'order' });
assert.deepEqual(slotsError([s('09:00', '12:00', 0)]), { index: 0, error: 'capacity' });
assert.deepEqual(slotsError([s('09:00', '12:00', 501)]), { index: 0, error: 'capacity' });
assert.equal(slotsError([s('09:00', '12:00', 500)]), null);
assert.deepEqual(slotsError([s('16:00', '19:00'), s('09:00', '16:30')]), { index: 0, error: 'overlap' }); // unsorted
assert.deepEqual(sortSlots([s('16:00', '19:00'), s('09:00', '12:00')]), [s('09:00', '12:00'), s('16:00', '19:00')]);

// The slot inputs: capacity as text; an empty or decimal capacity is refused.
assert.deepEqual(toSlotDrafts([s('09:00', '12:00')]), [{ start: '09:00', end: '12:00', capacity: '20' }]);
assert.deepEqual(slotsError(fromSlotDrafts([{ start: '09:00', end: '12:00', capacity: '' }])), { index: 0, error: 'capacity' });
assert.deepEqual(slotsError(fromSlotDrafts([{ start: '09:00', end: '12:00', capacity: '2.5' }])), { index: 0, error: 'capacity' });
assert.deepEqual(nextSlot([]), { start: '09:00', end: '12:00', capacity: '20' });
assert.deepEqual(nextSlot([{ start: '16:00', end: '19:00', capacity: '30' }]), { start: '19:00', end: '20:00', capacity: '30' });
assert.deepEqual(nextSlot([{ start: '22:00', end: '23:00', capacity: '5' }]), { start: '', end: '', capacity: '5' });

// §3.5 / §5.4: why a vendor isn't offered.
const farm = { latitude: 24.7, longitude: 46.6, address: null, instructions: null, phone: null, directionsUrl: '' };
assert.equal(notOfferedReason({ status: 'active', visitsEnabled: true, farm, offered: true }), null);
assert.equal(notOfferedReason({ status: 'suspended', visitsEnabled: true, farm, offered: false }), 'suspended');
assert.equal(notOfferedReason({ status: 'active', visitsEnabled: false, farm: null, offered: false }), 'disabled');
assert.equal(notOfferedReason({ status: 'active', visitsEnabled: true, farm: null, offered: false }), 'noFarm');

// The edit sheet (§5.4 body, §8 ranges): riyals → halalas, the farm or null.
const halalas = (v: string) => (/^\d+(\.\d{1,2})?$/.test(v.trim()) ? Math.round(Number(v) * 100) : null);
const d = toVendorDraft({ visitFeeHalalas: 5000, feeCreditAvailable: true, farm: { ...farm, address: 'مزرعة الخير' } });
assert.deepEqual(d, { fee: '50.00', feeCredit: true, latitude: '24.7', longitude: '46.6', address: 'مزرعة الخير', instructionsAr: '', instructionsEn: '' });
assert.deepEqual(readVendorDraft(d, true, halalas).value, { visitsEnabled: true, visitFeeHalalas: 5000, feeCreditAvailable: true, farm: { latitude: 24.7, longitude: 46.6, address: 'مزرعة الخير', instructions: null } });
// Arrival directions: trimmed, an empty one null, both empty → null, ≤ 500 each; read back from the farm.
assert.deepEqual(readVendorDraft({ ...d, instructionsAr: ' البوابة الشمالية ', instructionsEn: '  ' }, true, halalas).value?.farm?.instructions, { ar: 'البوابة الشمالية', en: null });
assert.equal(readVendorDraft({ ...d, instructionsAr: 'x'.repeat(500) }, true, halalas).errors, undefined);
assert.deepEqual(readVendorDraft({ ...d, instructionsAr: 'x'.repeat(501), instructionsEn: 'y'.repeat(501) }, true, halalas).errors, { instructionsAr: true, instructionsEn: true });
assert.deepEqual(readVendorDraft({ ...d, latitude: '', longitude: '', address: '', instructionsEn: 'gate' }, true, halalas).errors, { latitude: true, longitude: true }); // directions need a farm
assert.equal(toVendorDraft({ visitFeeHalalas: 0, feeCreditAvailable: false, farm: { ...farm, instructions: { ar: null, en: 'North gate' } } }).instructionsEn, 'North gate');
assert.deepEqual(readVendorDraft({ ...d, latitude: '', longitude: '', address: '' }, false, halalas).value?.farm, null);
assert.deepEqual(readVendorDraft({ ...d, address: ' ' }, true, halalas).value?.farm, { latitude: 24.7, longitude: 46.6, address: null, instructions: null });
assert.equal(readVendorDraft({ ...d, fee: '1000' }, true, halalas).value?.visitFeeHalalas, 100_000);
assert.deepEqual(readVendorDraft({ ...d, fee: '1000.01' }, true, halalas).errors, { fee: true });
assert.deepEqual(readVendorDraft({ ...d, fee: 'x' }, true, halalas).errors, { fee: true });
assert.deepEqual(readVendorDraft({ ...d, latitude: '15.9', longitude: '56.1', address: 'x' }, true, halalas).errors, { latitude: true, longitude: true, address: true });
assert.deepEqual(readVendorDraft({ ...d, longitude: '' }, true, halalas).errors, { longitude: true }); // one coordinate alone
assert.deepEqual(readVendorDraft({ ...d, latitude: '٢٤٫٧', longitude: '٤٦٫٦' }, true, halalas).value?.farm?.latitude, 24.7); // Arabic keyboard

// A server VALIDATION_FAILED → the inputs it names; nothing mapped → empty (the forms toast «تعذّر الحفظ»).
assert.deepEqual(templateFieldErrors({ 'defaultSlots.mon.2.capacity': 'x', 'defaultSlots.fri': 'x', bookingHorizonDays: 'x', 'defaultSlots.xyz.0': 'x' }), { nums: ['bookingHorizonDays'], slots: { mon: 2, fri: null } });
assert.deepEqual(templateFieldErrors({ other: 'x' }), { nums: [], slots: {} });
assert.deepEqual(sheetFieldErrors({ visitFeeHalalas: 'x', 'farm.instructions.ar': 'x' }), { fee: true, instructionsAr: true });
assert.deepEqual(sheetFieldErrors({ 'farm.instructions': 'x', farm: 'x' }), { instructionsAr: true, instructionsEn: true, latitude: true });
assert.deepEqual(sheetFieldErrors({ 'farm.instructions.en': 'x', 'farm.longitude': 'x', 'farm.address': 'x' }), { instructionsEn: true, longitude: true, address: true });
assert.deepEqual(sheetFieldErrors({ unknown: 'x' }), {});
console.log('visits: ok');
