// Self-check, run with: node --experimental-strip-types src/lib/session.test.ts
import assert from 'node:assert/strict';
import { signedOutCode, signedOutCookie } from './session.ts';

// Only the two account codes are kept; a forged, stale or missing value is ignored.
assert.equal(signedOutCode('ACCOUNT_DISABLED'), 'ACCOUNT_DISABLED');
assert.equal(signedOutCode('VENDOR_SUSPENDED'), 'VENDOR_SUSPENDED');
for (const raw of [undefined, '', 'UNAUTHORIZED', 'account_disabled', 'ACCOUNT_DISABLED ', '<script>']) assert.equal(signedOutCode(raw), undefined);
assert.equal(signedOutCookie('kitchen'), 'jz_out_kitchen');
console.log('session: ok');
