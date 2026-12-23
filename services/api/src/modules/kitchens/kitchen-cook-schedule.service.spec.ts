import type { CheckoutDay } from '@modules/scheduling';
import { KitchenCookScheduleService } from './kitchen-cook-schedule.service';

function service(
  vendorId: string | null,
  days: CheckoutDay[],
  time: string | null = '18:00',
) {
  const requests: unknown[] = [];
  const scheduling = {
    availableDays: (request: unknown) => {
      requests.push(request);
      return Promise.resolve(days);
    },
  };
  const settings = {
    current: () =>
      Promise.resolve({ cutoffs: { cooked: { time, leadDays: 1 } } }),
  };
  const vendors = { platformVendorId: () => Promise.resolve(vendorId) };
  return {
    requests,
    schedule: new KitchenCookScheduleService(
      scheduling as never,
      settings as never,
      vendors as never,
    ),
  };
}

const closed: CheckoutDay = {
  date: '2026-12-23',
  isAvailable: false,
  reason: 'PAST_CUTOFF',
  window: null,
  label: null,
  hijriDay: null,
  slots: null,
};
const open: CheckoutDay = {
  date: '2026-12-24',
  isAvailable: true,
  reason: null,
  window: { start: '16:00', end: '22:00' },
  label: null,
  hijriDay: null,
  slots: null,
};

describe('KitchenCookScheduleService', () => {
  it('answers the first open delivery day of the platform store for a cooked cart', async () => {
    const { schedule, requests } = service('platform', [closed, open]);
    await expect(schedule.cookingDay()).resolves.toEqual({
      earliestDate: '2026-12-24',
      windowStart: '16:00',
      sameDayCutoff: '18:00',
    });
    expect(requests).toEqual([
      { vendorId: 'platform', method: 'delivery', orderTypes: ['cooked'] },
    ]);
  });

  it('answers no date when no day is open, keeping the cut-off', async () => {
    const { schedule } = service('platform', [closed], null);
    await expect(schedule.cookingDay()).resolves.toEqual({
      earliestDate: null,
      windowStart: null,
      sameDayCutoff: null,
    });
  });

  it('answers no date without a platform store, without asking scheduling', async () => {
    const { schedule, requests } = service(null, [open]);
    await expect(schedule.cookingDay()).resolves.toEqual({
      earliestDate: null,
      windowStart: null,
      sameDayCutoff: '18:00',
    });
    expect(requests).toEqual([]);
  });
});
