import { OccasionMapper } from './occasion.mapper';
import type { OccasionRequestRow } from './occasion-request-row.type';

const AT = new Date('2026-12-23T09:00:00.000Z');
const LATER = new Date('2026-12-23T09:00:01.000Z');

function row(
  events: ReadonlyArray<{ id: string; kind: string; createdAt: Date }>,
): OccasionRequestRow {
  return {
    id: 'r1',
    number: 7,
    userId: 'u1',
    typeId: 't1',
    type: { id: 't1', code: 'aqiqah', nameAr: 'عقيقة', nameEn: 'Aqiqah' },
    status: 'quoted',
    hostName: 'Host',
    guestCount: null,
    eventDate: new Date('2027-01-10T00:00:00.000Z'),
    windowStart: '12:00',
    windowEnd: '14:00',
    fulfilment: 'pickup',
    addressSnapshot: null,
    savedAddressId: null,
    locationNote: null,
    notes: null,
    estimateHalalas: 100_000n,
    quotedHalalas: 100_000n,
    carcassUnitHalalas: null,
    servicesHalalas: 0,
    deliveryHalalas: 0,
    quoteNote: null,
    quotedAt: AT,
    quotedById: null,
    quoteExpiresAt: LATER,
    depositPct: 30,
    reviewReason: null,
    changeRequestNote: null,
    orderId: null,
    balanceMethod: null,
    balanceDueAt: null,
    depositPaidAt: null,
    balanceOverdueAt: null,
    cancelledBy: null,
    cancelReason: null,
    createdAt: AT,
    updatedAt: AT,
    lines: [],
    events: events.map((event) => ({
      ...event,
      requestId: 'r1',
      actorType: 'system',
      actorId: null,
      note: null,
    })),
  };
}

describe('OccasionMapper timeline order', () => {
  it('orders rows of one instant by the lifecycle, whatever their ids', () => {
    const request = OccasionMapper.toRequest(
      row([
        { id: 'a', kind: 'cancelled', createdAt: AT },
        { id: 'b', kind: 'quoted', createdAt: AT },
        { id: 'c', kind: 'rejected', createdAt: AT },
        { id: 'd', kind: 'accepted', createdAt: AT },
        { id: 'e', kind: 'change_requested', createdAt: AT },
        { id: 'f', kind: 'expired', createdAt: AT },
        { id: 'g', kind: 'created', createdAt: AT },
      ]),
    );

    expect(request.events.map((event) => event.kind)).toEqual([
      'created',
      'expired',
      'change_requested',
      'quoted',
      'accepted',
      'rejected',
      'cancelled',
    ]);
  });

  it('reads an expire-on-read followed by a quote as expired then quoted', () => {
    const request = OccasionMapper.toRequest(
      row([
        { id: '1', kind: 'quoted', createdAt: AT },
        { id: '2', kind: 'expired', createdAt: AT },
      ]),
    );

    expect(request.events.map((event) => event.kind)).toEqual([
      'expired',
      'quoted',
    ]);
  });

  it('keeps time first: an earlier row stays first whatever its kind', () => {
    const request = OccasionMapper.toRequest(
      row([
        { id: '1', kind: 'created', createdAt: LATER },
        { id: '2', kind: 'cancelled', createdAt: AT },
      ]),
    );

    expect(request.events.map((event) => event.kind)).toEqual([
      'cancelled',
      'created',
    ]);
  });
});
