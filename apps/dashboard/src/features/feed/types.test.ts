// Plain-node checks of the feed helpers and the mock's §3.2 rules: node --experimental-strip-types src/features/feed/types.test.ts
import assert from 'node:assert/strict';
import { isLive, postAllowedActions, reportAllowedActions, reportMatches, reportStatusAfter, restoredStatus, riyadhDay } from './rules.mock.ts';
import { noteFor, postBadges, reportBadge, settingsError } from './types.ts';

// Badges: reported first, then the status, then banned.
assert.deepEqual(postBadges({ status: 'active', openReports: 2 }, true), [{ key: 'reported', type: 'warning' }, { key: 'active', type: 'success' }, { key: 'banned', type: 'danger' }]);
assert.deepEqual(postBadges({ status: 'closed', openReports: 0 }, false), [{ key: 'closed', type: 'neutral' }]);
assert.deepEqual(postBadges({ status: 'removed', openReports: 0 }, false), [{ key: 'removed', type: 'danger' }]);
assert.deepEqual(reportBadge('open'), { key: 'open', type: 'danger' });
assert.deepEqual(reportBadge('in_review'), { key: 'in_review', type: 'info' });
assert.deepEqual(reportBadge('actioned'), reportBadge('dismissed'));
assert.equal(reportBadge('dismissed').key, 'closed');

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
assert.deepEqual(reportAllowedActions({ status: 'in_review', actions: [{ action: 'warn' }] }, { postStatus: 'deleted', userBanned: true }), ['close']);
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

console.log('feed: ok');
