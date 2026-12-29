import { isDepositDueSoon } from './is-deposit-due-soon';

const dueAt = new Date('2026-12-30T09:00:00.000Z');
const at = (msBefore: number) => new Date(dueAt.getTime() - msBefore);
const HOUR = 3_600_000;

describe('isDepositDueSoon', () => {
  it('is due soon from the lead up to the due time', () => {
    expect(isDepositDueSoon(dueAt, at(6 * HOUR), 48)).toBe(true);
    expect(isDepositDueSoon(dueAt, at(1), 48)).toBe(true);
  });
  it('is not before the lead', () => {
    expect(isDepositDueSoon(dueAt, at(6 * HOUR + 1), 48)).toBe(false);
  });
  it('is not at or after the due time', () => {
    expect(isDepositDueSoon(dueAt, dueAt, 48)).toBe(false);
    expect(isDepositDueSoon(dueAt, at(-1), 48)).toBe(false);
  });
});
