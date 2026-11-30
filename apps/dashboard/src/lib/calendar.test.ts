import assert from 'node:assert/strict';
import { monthCells, shiftDay, shiftMonth } from './calendar.ts';

// January 2026 starts on a Thursday: five blanks from Saturday.
const jan = monthCells('2026-01');
assert.equal(jan.indexOf('2026-01-01'), 5);
assert.equal(jan.at(-1), '2026-01-31');
assert.equal(monthCells('2026-02').filter(Boolean).length, 28);
assert.equal(shiftMonth('2026-01', -1), '2025-12');
assert.equal(shiftMonth('2026-12', 1), '2027-01');
assert.equal(shiftDay('2026-02-28', 1), '2026-03-01');
assert.equal(shiftDay('2026-01-01', -1), '2025-12-31');
console.log('calendar: ok');
