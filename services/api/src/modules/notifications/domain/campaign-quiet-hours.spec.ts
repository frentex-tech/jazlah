import { campaignQuietWaitMinutes } from './campaign-quiet-hours';
describe('campaignQuietWaitMinutes', () => {
  it.each([
    [9 * 60, 0],
    [22 * 60 + 59, 0],
    [23 * 60, 10 * 60],
    [0, 9 * 60],
    [8 * 60 + 59, 1],
  ])('at Riyadh minute %i waits %i minutes', (minute, wait) => {
    expect(campaignQuietWaitMinutes(minute)).toBe(wait);
  });
});
