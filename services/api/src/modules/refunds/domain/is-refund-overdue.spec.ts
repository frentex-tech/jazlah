import { isRefundOverdue } from './is-refund-overdue';

const made = new Date('2026-12-20T09:00:00.000Z');
const at = (ms: number) => new Date(made.getTime() + ms);
const day = 24 * 60 * 60 * 1_000;

describe('isRefundOverdue', () => {
  it('is overdue only while pending, after more than a day', () => {
    expect(
      isRefundOverdue({ status: 'pending', createdAt: made }, at(day)),
    ).toBe(false);
    expect(
      isRefundOverdue({ status: 'pending', createdAt: made }, at(day + 1)),
    ).toBe(true);
    expect(
      isRefundOverdue({ status: 'succeeded', createdAt: made }, at(2 * day)),
    ).toBe(false);
    expect(
      isRefundOverdue({ status: 'failed', createdAt: made }, at(2 * day)),
    ).toBe(false);
  });
});
