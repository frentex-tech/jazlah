import { depositDueSoonLead } from './deposit-due-soon-lead';

const HOUR = 3_600_000;

describe('depositDueSoonLead', () => {
  it.each([
    [1, 1 * HOUR],
    [2, 1 * HOUR],
    [12, 6 * HOUR],
    [48, 6 * HOUR],
    [168, 6 * HOUR],
    [5, 2.5 * HOUR],
  ])('at %i h is %i ms', (hours, lead) => {
    expect(depositDueSoonLead(hours)).toBe(lead);
  });
});
