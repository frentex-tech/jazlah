import { ErrorCode } from '@common/errors/error-code.enum';
import type { DbContext } from '@infra/database/db-context';
import { AdhaSlotBookingsService } from './adha-slot-bookings.service';

const SLOT = 'slot-1';
const VENDOR = 'vendor-1';

/**
 * The refusals of `reserve`, before and after its conditional update. The update itself
 * and the race are proved against the database in `test/adha-booking.e2e-spec.ts`.
 */
describe('AdhaSlotBookingsService.reserve', () => {
  function build(capacity: number | null, booked: number, expired: number) {
    const db = {
      client: {
        $executeRaw: (strings: TemplateStringsArray) =>
          // The INSERT makes the row; the conditional UPDATE finds no room.
          Promise.resolve(strings.join('').includes('INSERT') ? 1 : 0),
        adhaSlotBooking: {
          findUnique: () => Promise.resolve({ carcassesBooked: booked }),
        },
      },
    } as unknown as DbContext;
    return new AdhaSlotBookingsService(
      db,
      {
        execute: () => Promise.resolve(new Map([[SLOT, expired]])),
      },
      { run: (work) => work() },
      { lockSlotCapacity: () => Promise.resolve(capacity) },
    );
  }

  it('is DAY_FULL with remaining as the days list counts it: expired unpaid carcasses released', async () => {
    await expect(
      build(10, 9, 2).reserve({ slotId: SLOT, vendorId: VENDOR, carcasses: 4 }),
    ).rejects.toMatchObject({
      code: ErrorCode.DAY_FULL,
      details: { slotId: SLOT, remaining: 3 },
    });
  });

  it('is ADHA_SLOT_REQUIRED notOnDate when adha has no such slot', async () => {
    await expect(
      build(null, 0, 0).reserve({
        slotId: SLOT,
        vendorId: VENDOR,
        carcasses: 1,
      }),
    ).rejects.toMatchObject({
      code: ErrorCode.ADHA_SLOT_REQUIRED,
      details: { reason: 'notOnDate' },
    });
  });

  it('is ADHA_SLOT_REQUIRED notOnDate while the calendar port is unbound', async () => {
    const service = new AdhaSlotBookingsService(
      {} as DbContext,
      { execute: () => Promise.resolve(new Map()) },
      { run: (work) => work() },
      null,
    );
    await expect(
      service.reserve({ slotId: SLOT, vendorId: VENDOR, carcasses: 1 }),
    ).rejects.toMatchObject({ code: ErrorCode.ADHA_SLOT_REQUIRED });
  });
});
