import type { OutboxStore } from '@infra/database/outbox-store';
import { FINANCE_REFERENCE_TYPES } from '../domain/finance-reference-types.constants';
import { FINANCE_TOPICS } from './finance-topics.constants';
import { OrdersDeliveryFinanceReports } from './orders-delivery-finance-reports';

type OutboxRow = Awaited<ReturnType<OutboxStore['between']>>[number];

const VENDOR_ID = '11111111-1111-4111-8111-111111111111';

function rowOf(createdAt: string, payload: unknown, index: number): OutboxRow {
  return {
    id: `00000000-0000-4000-8000-00000000000${index}`,
    sourceKey: `visit-earning-${index}`,
    topic: FINANCE_TOPICS.visitEarnings,
    payload: payload as OutboxRow['payload'],
    createdAt: new Date(createdAt),
    processedAt: null,
  };
}

function earning(grossHalalas: string, index: number) {
  return {
    referenceType: FINANCE_REFERENCE_TYPES.visitFee,
    referenceId: `22222222-2222-4222-8222-22222222222${index}`,
    vendorId: VENDOR_ID,
    grossHalalas,
    reference: `BK-${index}`,
  };
}

function reportsOn(rows: OutboxRow[]) {
  const between = jest.fn(
    (topic: string, from: Date, to: Date): Promise<OutboxRow[]> => {
      void topic;
      void from;
      void to;
      return Promise.resolve(rows);
    },
  );
  const reports = new OrdersDeliveryFinanceReports(
    {} as never,
    {} as never,
    {} as never,
    {} as never,
    { between } as unknown as OutboxStore,
  );
  return { reports, between };
}

describe('OrdersDeliveryFinanceReports.visitVatByDay (#1055)', () => {
  it('reads the visit earnings written from the start of `from` to the start of the day after `to`, Riyadh time', async () => {
    const { reports, between } = reportsOn([]);

    await expect(
      reports.visitVatByDay('2026-12-17', '2026-12-18'),
    ).resolves.toEqual([]);

    expect(between).toHaveBeenCalledWith(
      FINANCE_TOPICS.visitEarnings,
      new Date('2026-12-16T21:00:00.000Z'),
      new Date('2026-12-18T21:00:00.000Z'),
    );
  });

  it('puts each earning on its Riyadh day (UTC+3) and its VAT rounded half up per entry, skipping malformed ones', async () => {
    const { reports } = reportsOn([
      rowOf('2026-12-17T20:59:59.999Z', earning('5000', 1), 1),
      rowOf('2026-12-17T20:00:00.000Z', earning('1', 2), 2),
      rowOf('2026-12-17T21:00:00.000Z', earning('4', 3), 3),
      rowOf('2026-12-17T22:00:00.000Z', earning('4', 4), 4),
      rowOf('2026-12-17T23:00:00.000Z', earning('12.5', 5), 5),
      rowOf('2026-12-17T23:30:00.000Z', { grossHalalas: '9999' }, 6),
      // 16 digits: past a safe integer, dropped rather than a RangeError.
      rowOf('2026-12-17T23:45:00.000Z', earning('9007199254740993', 7), 7),
    ]);

    const days = await reports.visitVatByDay('2026-12-17', '2026-12-18');

    expect(
      days.map((day) => [
        day.date,
        day.earnings,
        day.total.halalas,
        day.vat.halalas,
      ]),
    ).toEqual([
      // 5000 × 15/115 = 652.17 → 652; 1 × 15/115 = 0.13 → 0.
      ['2026-12-17', 2, 5_001, 652],
      // 4 × 15/115 = 0.52 → 1 each: per entry 2, not round(8 × 15/115) = 1.
      ['2026-12-18', 2, 8, 2],
    ]);
  });
});
