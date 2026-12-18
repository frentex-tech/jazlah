import assert from 'node:assert/strict';
import { sentryOptions, sentryOrigin } from './sentry.ts';

assert.equal(sentryOrigin(undefined), '');
assert.equal(sentryOrigin(''), '');
assert.equal(sentryOrigin('https://key@o1.ingest.de.sentry.io/42'), 'https://o1.ingest.de.sentry.io');
const options = sentryOptions('https://key@o1.ingest.de.sentry.io/42');
assert.equal(options.tracesSampleRate, 0);
assert.deepEqual(options.dataCollection, {
  userInfo: false,
  cookies: false,
  httpHeaders: false,
  httpBodies: [],
  urlQueryParams: false,
});
console.log('sentry: ok');
