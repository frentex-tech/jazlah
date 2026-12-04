import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { slaughterInstant } from './slaughter-time.ts';

const now = Date.parse('2026-12-04T08:00:00Z');

test('interprets a Riyadh wall-clock time independently of the machine timezone', () => {
  assert.equal(slaughterInstant('2026-12-04T11:00', now), '2026-12-04T11:00:00+03:00');
});

test('rejects blank, partial, invalid calendar, and future values', () => {
  for (const local of ['', '2026-12-04T', '2026-02-30T10:00', '2026-12-04T11:01']) {
    assert.equal(slaughterInstant(local, now), undefined);
  }
});
