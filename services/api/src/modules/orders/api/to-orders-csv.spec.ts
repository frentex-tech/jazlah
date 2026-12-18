import { InMemoryOrderRepository } from '../domain/fakes/in-memory-order.repository.fake';
import { placeTestOrder } from '../domain/fakes/place-test-order.fake';
import { toOrdersCsv } from './to-orders-csv';

describe('toOrdersCsv', () => {
  async function summaries(
    options: Partial<Parameters<typeof placeTestOrder>[1]> = {},
  ) {
    const orders = new InMemoryOrderRepository();
    await placeTestOrder(orders, {
      number: 'JZ-1',
      // 23:59 on 2026-12-01 in Riyadh, still 20:59 UTC.
      at: new Date('2026-12-01T20:59:00.000Z'),
      ...options,
    });
    return orders.listOldestFirst({});
  }

  it('starts with a BOM and a header, one CRLF row per order, Riyadh times', async () => {
    const csv = toOrdersCsv(await summaries());
    const [header, row, end] = csv.split('\r\n');

    expect(csv.startsWith('\uFEFFnumber,placedAt,status,')).toBe(true);
    expect(header?.split(',')).toHaveLength(12);
    expect(row?.startsWith('JZ-1,2026-12-01 23:59,new,')).toBe(true);
    expect(row?.split(',')).toHaveLength(12);
    expect(end).toBe('');
  });

  it('quotes commas and quotes, and keeps formulas and phones as text', async () => {
    const csv = toOrdersCsv(
      await summaries({
        customerName: '=HYPERLINK("x"),1',
        customerPhone: '+966500000001',
      }),
    );

    expect(csv).toContain(`,"'=HYPERLINK(""x""),1",'+966500000001,`);
  });

  it('is only the header for no orders', () => {
    expect(toOrdersCsv([])).toBe(
      '\uFEFFnumber,placedAt,status,vendor,customerName,customerPhone,orderType,fulfilment,fulfilmentDate,paymentMethod,items,totalHalalas\r\n',
    );
  });
});
