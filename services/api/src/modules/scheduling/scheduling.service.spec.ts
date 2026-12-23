import { AppError } from '@common/errors/app-error';
import { ErrorCode } from '@common/errors/error-code.enum';
import { FixedClock } from '@common/time/fixed-clock.fake';
import { adhaRules, seasonDay } from './adha-day-rules.fake';
import type { AdhaCalendar } from './adha-calendar.port';
import { SchedulingService } from './scheduling.service';

const NOW = new Date('2027-05-10T06:00:00.000Z');
const ADHA = {
  vendorId: 'v1',
  method: 'delivery' as const,
  orderTypes: ['adha' as const],
};

function build(calendar: Pick<AdhaCalendar, 'season'> | null) {
  const asked: string[][] = [];
  const service = new SchedulingService(
    {
      current: () =>
        Promise.resolve({ cutoffs: { adha: { time: null, leadDays: 0 } } }),
    } as never,
    {} as never,
    {} as never,
    new FixedClock(NOW),
    {
      vendorBookedOf: (_vendorId: string, slotIds: readonly string[]) => {
        asked.push([...slotIds]);
        return Promise.resolve(new Map([['2027-05-16-am', 30]]));
      },
    } as never,
    calendar,
  );
  return { service, asked };
}

const season: Pick<AdhaCalendar, 'season'> = {
  season: () => Promise.resolve(adhaRules().season),
};

describe('SchedulingService for Adha (#131)', () => {
  it('answers the season days with the vendor’s remaining per slot', async () => {
    const { service, asked } = build(season);

    const days = await service.availableDays(ADHA);

    expect(asked).toEqual([['2027-05-16-am', '2027-05-16-pm']]);
    expect(days.map((day) => [day.date, day.isAvailable])).toEqual([
      ['2027-05-16', true],
    ]);
    expect(days[0]?.slots?.map((slot) => slot.remaining)).toEqual([0, 20]);
  });

  it('answers no day, and NOT_SEASON_DAY, without an active season or the adha module', async () => {
    for (const calendar of [null, { season: () => Promise.resolve(null) }]) {
      const { service } = build(calendar);
      expect(await service.availableDays(ADHA)).toEqual([]);
      await expect(
        service.assertDayAvailable(ADHA, '2027-05-16', 'slot'),
      ).rejects.toMatchObject({
        code: ErrorCode.DAY_NOT_AVAILABLE,
        details: { reason: 'NOT_SEASON_DAY' },
      });
    }
  });

  it('checks the slot of an Adha day, and answers its window', async () => {
    const { service } = build(season);

    expect(
      (await service.assertDayAvailable(ADHA, '2027-05-16', '2027-05-16-pm'))
        .window,
    ).toEqual({ start: '13:00', end: '17:00' });
    await expect(
      service.assertDayAvailable(ADHA, '2027-05-16', '2027-05-16-am'),
    ).rejects.toMatchObject({
      code: ErrorCode.DAY_FULL,
      details: { slotId: '2027-05-16-am', remaining: 0 },
    });
  });

  it('refuses a slot for an ordinary cart: ADHA_SLOT_REQUIRED notAdhaCart', async () => {
    const { service } = build(season);

    const error = await service
      .assertDayAvailable(
        { ...ADHA, orderTypes: ['ready_meat'] },
        '2027-05-16',
        'slot',
      )
      .catch((caught: unknown) => caught);

    expect(error).toBeInstanceOf(AppError);
    expect(error).toMatchObject({
      code: ErrorCode.ADHA_SLOT_REQUIRED,
      details: { reason: 'notAdhaCart' },
    });
  });

  it('finds a slot of the season by id for the cart', async () => {
    const { service } = build({
      season: () =>
        Promise.resolve({
          lastBookingDate: '2027-05-15',
          days: [seasonDay('2027-05-16'), seasonDay('2027-05-17')],
        }),
    });

    expect(await service.adhaSlot('2027-05-17-am')).toEqual({
      id: '2027-05-17-am',
      start: '07:00',
      end: '11:00',
      capacity: 30,
    });
    expect(await service.adhaSlot('missing')).toBeNull();
    expect(await build(null).service.adhaSlot('2027-05-17-am')).toBeNull();
  });
});
