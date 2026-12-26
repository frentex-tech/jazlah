// Plain-node checks of the feed helpers and the mock's §3.2 rules: node --experimental-strip-types src/features/feed/types.test.ts
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createTranslator } from 'next-intl';
import { isLive, postAllowedActions, reportAllowedActions, reportMatches, reportStatusAfter, restoredStatus, riyadhDay } from './rules.mock.ts';
import { type FeedT, isMediaUrl, nameOr, noteFor, postBadges, reportBadge, requestTitle, settingsError } from './types.ts';

// Badges: reported first, then the status, then banned.
assert.deepEqual(postBadges({ status: 'active', openReports: 2 }, true), [{ key: 'reported', type: 'warning' }, { key: 'active', type: 'success' }, { key: 'banned', type: 'danger' }]);
assert.deepEqual(postBadges({ status: 'closed', openReports: 0 }, false), [{ key: 'closed', type: 'neutral' }]);
assert.deepEqual(postBadges({ status: 'removed', openReports: 0 }, false), [{ key: 'removed', type: 'danger' }]);
assert.deepEqual(reportBadge('open'), { key: 'open', type: 'danger' });
assert.deepEqual(reportBadge('in_review'), { key: 'in_review', type: 'info' });
assert.deepEqual(reportBadge('actioned'), reportBadge('dismissed'));
assert.equal(reportBadge('dismissed').key, 'closed');

// Media URLs: https or a same-origin path only.
for (const ok of ['https://storage.jazla-sa.com/chat/m.jpg?X-Amz-Expires=300', '/login/vendor.jpg?chat=1']) assert.equal(isMediaUrl(ok), true, ok);
for (const bad of ['http://storage.jazla-sa.com/m.jpg', 'javascript:alert(1)', 'data:image/png;base64,AA', '//evil.example/m.jpg', '/\\evil.example/m.jpg', 'login/vendor.jpg', '']) assert.equal(isMediaUrl(bad), false, bad);

// Notes: required only with `other`; empty becomes null.
assert.deepEqual(noteFor('other', '  '), { note: null, missing: true });
assert.deepEqual(noteFor('fraud', ''), { note: null, missing: false });
assert.deepEqual(noteFor('other', ' سبب '), { note: 'سبب', missing: false });

// Settings: expiringSoonHours < listingDays × 24.
assert.equal(settingsError({ listingDays: 30, expiringSoonHours: 48, buyRequestDays: 14, maxActiveListings: 20 }), null);
assert.equal(settingsError({ listingDays: 7, expiringSoonHours: 168, buyRequestDays: 14, maxActiveListings: 20 }), 'expiringSoonHours');

// §3.2 allowed actions.
const live = { postStatus: 'active' as const, userBanned: false };
assert.deepEqual(reportAllowedActions({ status: 'open', actions: [] }, live), ['remove_content', 'warn', 'ban', 'dismiss']);
// The contract's #2041: warned, in review.
assert.deepEqual(reportAllowedActions({ status: 'in_review', actions: [{ action: 'warn' }] }, live), ['remove_content', 'ban', 'close']);
assert.deepEqual(reportAllowedActions({ status: 'open', actions: [] }, { postStatus: 'removed', userBanned: true }), ['warn', 'dismiss']);
assert.deepEqual(reportAllowedActions({ status: 'in_review', actions: [{ action: 'warn' }] }, { postStatus: null, userBanned: true }), ['close']);
assert.deepEqual(reportAllowedActions({ status: 'actioned', actions: [] }, live), []);
assert.deepEqual(reportAllowedActions({ status: 'dismissed', actions: [] }, live), []);
assert.equal(reportStatusAfter('remove_content'), 'in_review');
assert.equal(reportStatusAfter('warn'), 'in_review');
assert.equal(reportStatusAfter('ban'), 'actioned');
assert.equal(reportStatusAfter('close'), 'actioned');
assert.equal(reportStatusAfter('dismiss'), 'dismissed');
assert.ok(isLive('open') && isLive('in_review') && !isLive('actioned') && !isLive('dismissed'));

// §5.3 post actions and restore.
assert.deepEqual(postAllowedActions('removed'), ['restore']);
assert.deepEqual(postAllowedActions('paused'), ['remove']);
const now = new Date('2026-12-27T00:00:00.000Z');
assert.equal(restoredStatus('active', '2027-01-25T10:00:00.000Z', now), 'active');
assert.equal(restoredStatus('open', '2026-12-26T10:00:00.000Z', now), 'expired');

// Riyadh days and report search.
assert.equal(riyadhDay('2026-12-26T21:30:00.000Z'), '2026-12-27');
assert.equal(riyadhDay('2026-12-26T20:59:00.000Z'), '2026-12-26');
const r = { number: 2041, reporter: { name: 'سلطان القحطاني' }, reportedUser: { name: 'مؤسسة السهل للأعلاف' } };
assert.ok(reportMatches(r, '#2041') && reportMatches(r, '2041') && reportMatches(r, 'السهل'));
assert.ok(!reportMatches(r, '204') && !reportMatches(r, 'نورة'));

// The built buy-request title (§5.3) with the unit plurals of messages/{ar,en}.json.
const tr = (locale: 'ar' | 'en') => {
  const messages = JSON.parse(readFileSync(new URL(`../../../messages/${locale}.json`, import.meta.url), 'utf8'));
  return createTranslator({ locale, messages, namespace: 'feed' }) as unknown as FeedT;
};
const alfalfa = { id: 'x', code: 'alfalfa', name: { ar: 'برسيم', en: 'Alfalfa' } };
const title = (locale: 'ar' | 'en', quantity: number, unit: 'bale' | 'ton' | 'kg' | 'bag') => requestTitle(tr(locale), { quantity, unit, type: alfalfa }, locale);
assert.equal(title('ar', 5, 'ton'), 'مطلوب 5 أطنان برسيم');
assert.equal(title('ar', 1, 'bale'), 'مطلوب بالة واحدة برسيم');
assert.equal(title('ar', 2, 'bag'), 'مطلوب كيسان برسيم');
assert.equal(title('ar', 200, 'bag'), 'مطلوب 200 كيس برسيم');
assert.equal(title('ar', 50, 'kg'), 'مطلوب 50 كجم برسيم');
assert.equal(title('en', 5, 'ton'), 'Wanted: 5 tons Alfalfa');
assert.equal(title('en', 1, 'bale'), 'Wanted: 1 bale Alfalfa');

// A null name (the API's) reads as the fallback, never «null».
assert.equal(nameOr(tr('ar'), null, true), 'بائع جزلة');
assert.equal(nameOr(tr('en'), null), 'Jazlah user');
assert.equal(nameOr(tr('en'), 'Noura'), 'Noura');
assert.ok(reportMatches({ number: 1, reporter: { name: null }, reportedUser: { name: 'السهل' } }, 'السهل'));

console.log('feed: ok');
