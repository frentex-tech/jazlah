import { strict as assert } from 'node:assert';
import { test } from 'node:test';
import { validateSlaughterTime } from './slaughter-time.ts';

const now = Date.parse('2026-12-04T08:00:00Z');

test('interprets a Riyadh wall-clock time independently of the machine timezone', () => {
  assert.deepEqual(validateSlaughterTime('2026-12-04T11:00', now), { slaughteredAt: '2026-12-04T11:00:00+03:00' });
});

test('requires both date and time before validating the instant', () => {
  for (const local of ['', '2026-12-04T', 'T11:00']) {
    assert.deepEqual(validateSlaughterTime(local, now), { error: 'slaughter.required' });
  }
});

test('rejects invalid and future instants', () => {
  for (const local of ['2026-02-30T10:00', '2026-12-04T11:01', '2026-12-04T99:00']) {
    assert.deepEqual(validateSlaughterTime(local, now), { error: 'slaughter.invalid' });
  }
});
