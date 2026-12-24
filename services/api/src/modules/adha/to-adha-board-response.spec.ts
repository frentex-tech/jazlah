import { seasonRow } from './adha-season-test-data.fake';
import type { AdhaBoardInput } from './adha-board-input.type';
import { toAdhaBoardResponse } from './to-adha-board-response';

const NAEEMI = { id: 'meat-1', name: { ar: 'نعيمي', en: 'Naeemi' } };
const CAMEL = { id: 'meat-2', name: { ar: 'حاشي', en: 'Young camel' } };

function input(changes: Partial<AdhaBoardInput> = {}): AdhaBoardInput {
  return {
    // slot-1 07:00–11:00 capacity 30, slot-2 13:00–17:00 capacity 20, per vendor.
    season: seasonRow({ isActive: true }),
    now: new Date('2027-05-10T09:00:00.000Z'),
    vendorId: null,
    participatingVendorIds: ['v1', 'v2'],
    booked: [
      { slotId: 'slot-1', vendorId: 'v1', carcasses: 30 },
      { slotId: 'slot-1', vendorId: 'v2', carcasses: 30 },
      { slotId: 'slot-2', vendorId: 'v2', carcasses: 28 },
    ],
    sums: [
      { slotId: 'slot-1', vendorId: 'v1', productId: 'naeemi', carcasses: 30 },
      { slotId: 'slot-1', vendorId: 'v2', productId: 'naeemi', carcasses: 22 },
      { slotId: 'slot-1', vendorId: 'v2', productId: 'camel', carcasses: 8 },
      { slotId: 'slot-2', vendorId: 'v2', productId: 'plain', carcasses: 28 },
    ],
    meatTypes: new Map([
      ['naeemi', NAEEMI],
      ['camel', CAMEL],
      ['plain', null],
    ]),
    vendorNames: new Map([
      ['v1', 'ملحمة الريان'],
      ['v2', 'جزلة'],
      ['v3', 'ملحمة ثالثة'],
    ]),
    ...changes,
  };
}

describe('toAdhaBoardResponse', () => {
  it('multiplies the season capacity by the vendors counted, and sums what is booked', () => {
    const board = toAdhaBoardResponse(input());

    expect(board).toMatchObject({
      hijriYear: 1448,
      phase: 'direct',
      thresholds: { almostFullPercent: 80 },
      vendorCount: 2,
    });
    const [day] = board.days;
    expect(day).toMatchObject({
      date: '2027-05-16',
      label: { ar: 'يوم العيد', en: 'Eid day' },
      hijriDay: 10,
      booked: 88,
      capacity: 100,
      percent: 88,
      status: 'almost_full',
    });
    expect(
      day.slots.map((slot) => [
        slot.id,
        slot.start,
        slot.end,
        slot.booked,
        slot.capacity,
        slot.percent,
        slot.status,
      ]),
    ).toEqual([
      ['slot-1', '07:00', '11:00', 60, 60, 100, 'full'],
      ['slot-2', '13:00', '17:00', 28, 40, 70, 'available'],
    ]);
  });

  it('counts carcasses by meat type, most first, with a null bucket for none', () => {
    const [day] = toAdhaBoardResponse(input()).days;

    expect(day.slots[0].byMeatType).toEqual([
      { meatTypeId: 'meat-1', name: NAEEMI.name, count: 52 },
      { meatTypeId: 'meat-2', name: CAMEL.name, count: 8 },
    ]);
    expect(day.slots[1].byMeatType).toEqual([
      {
        meatTypeId: null,
        name: { ar: 'غير محدد', en: 'Unspecified' },
        count: 28,
      },
    ]);
  });

  it('lists each vendor against its own capacity, by name', () => {
    const [day] = toAdhaBoardResponse(input()).days;

    expect(day.vendors).toEqual([
      {
        vendorId: 'v2',
        name: 'جزلة',
        booked: 58,
        capacity: 50,
        percent: 116,
        status: 'full',
      },
      {
        vendorId: 'v1',
        name: 'ملحمة الريان',
        booked: 30,
        capacity: 50,
        percent: 60,
        status: 'available',
      },
    ]);
  });

  it('keeps a vendor no longer counted but with bookings: booked can pass capacity, not capped', () => {
    const board = toAdhaBoardResponse(
      input({ participatingVendorIds: ['v1'] }),
    );

    expect(board.vendorCount).toBe(1);
    expect(board.days[0]).toMatchObject({
      booked: 88,
      capacity: 50,
      percent: 176,
      status: 'full',
    });
    expect(board.days[0].vendors.map((vendor) => vendor.vendorId)).toEqual([
      'v2',
      'v1',
    ]);
  });

  it('narrows to one vendor: capacity × 1 and only that vendor', () => {
    const board = toAdhaBoardResponse(
      input({
        vendorId: 'v1',
        booked: input().booked.filter((row) => row.vendorId === 'v1'),
        sums: input().sums.filter((sum) => sum.vendorId === 'v1'),
      }),
    );

    expect(board.vendorCount).toBe(1);
    expect(board.days[0]).toMatchObject({
      booked: 30,
      capacity: 50,
      percent: 60,
    });
    expect(board.days[0].slots[0]).toMatchObject({
      capacity: 30,
      status: 'full',
    });
    expect(board.days[0].vendors.map((vendor) => vendor.vendorId)).toEqual([
      'v1',
    ]);
  });

  it('counts booked from the slot bookings, not the orders: a carcass kept by an order cancelled after preparing stays booked (QA P-6)', () => {
    const board = toAdhaBoardResponse(
      input({
        vendorId: 'v3',
        participatingVendorIds: ['v3'],
        booked: [{ slotId: 'slot-2', vendorId: 'v3', carcasses: 3 }],
        sums: [
          {
            slotId: 'slot-2',
            vendorId: 'v3',
            productId: 'naeemi',
            carcasses: 1,
          },
        ],
      }),
    );

    const slot = board.days[0].slots[1];
    expect(slot).toMatchObject({ booked: 3, capacity: 20, percent: 15 });
    expect(slot.byMeatType).toEqual([
      { meatTypeId: 'meat-1', name: NAEEMI.name, count: 1 },
    ]);
    expect(board.days[0].vendors).toEqual([
      expect.objectContaining({ vendorId: 'v3', booked: 3 }),
    ]);
  });

  it('answers a closed phase and no vendor as 0 capacity', () => {
    const board = toAdhaBoardResponse(
      input({
        season: seasonRow({ isActive: false }),
        participatingVendorIds: [],
        booked: [],
        sums: [],
      }),
    );

    expect(board.phase).toBe('closed');
    expect(board.vendorCount).toBe(0);
    expect(board.days[0]).toMatchObject({ booked: 0, capacity: 0, percent: 0 });
    expect(board.days[0].vendors).toEqual([]);
  });
});
