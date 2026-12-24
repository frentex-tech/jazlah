import { lateMinutesOf } from './late-minutes-of';

const dueAt = new Date('2026-12-24T13:00:00.000Z');
const job = (readyAt: Date | null, status: 'ready' | 'cancelled' = 'ready') =>
  ({ status, dueAt, timestamps: { readyAt } }) as Parameters<
    typeof lateMinutesOf
  >[0];

describe('lateMinutesOf', () => {
  it('counts whole minutes past due, at least 0', () => {
    expect(lateMinutesOf(job(new Date('2026-12-24T13:07:59.000Z')))).toBe(7);
    expect(lateMinutesOf(job(new Date('2026-12-24T12:00:00.000Z')))).toBe(0);
  });

  it('is null until ready and on a cancelled job', () => {
    expect(lateMinutesOf(job(null))).toBeNull();
    expect(
      lateMinutesOf(job(new Date('2026-12-24T14:00:00.000Z'), 'cancelled')),
    ).toBeNull();
  });
});
