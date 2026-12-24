import { Money } from '@common/money/money';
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
    const rows = await orders.listForExport({});
    return rows.map((row) => ({ ...row, refunded: Money.of(12_000) }));
  }

  it('starts with a BOM and an Arabic header, one CRLF row per order, Riyadh times', async () => {
    const csv = toOrdersCsv(await summaries());
    const [header, row, end] = csv.split('\r\n');

    expect(csv.startsWith('\uFEFFرقم الطلب,وقت الطلب,الحالة,')).toBe(true);
    expect(header?.split(',')).toHaveLength(20);
    expect(row).toBe(
      'JZ-1,2026-12-01 23:59,بانتظار التأكيد,م,Abdullah,0500000001,لحوم جاهزة,استلام من المتجر,2026-11-28,عند الاستلام,1,' +
        // A COD order not delivered yet: no cash collected (QA R-M-1).
        '970.00,0.00,0.00,0.00,970.00,126.52,0.00,0.00,120.00',
    );
    expect(end).toBe('');
  });

  it('writes English words and the wallet and card or cash parts that paid with `en` (QA M-13, U-16, R-M-1)', async () => {
    const [order] = await summaries();
    const csv = toOrdersCsv(
      [
        {
          ...order,
          walletPaid: Money.of(25_000),
          cardOrCashPaid: Money.of(72_000),
        },
      ],
      'en',
    );
    const [header, row] = csv.split('\r\n');

    expect(header).toBe(
      '\uFEFFOrder number,Placed at,Status,Store,Customer,Customer phone,Order type,Fulfilment,Fulfilment date,Payment method,Items,' +
        'Subtotal (SAR),Delivery fee (SAR),Coupon discount (SAR),Points discount (SAR),Total (SAR),VAT (SAR),Paid from wallet (SAR),Paid by card or cash (SAR),Refunded (SAR)',
    );
    expect(row).toContain(',Awaiting confirmation,S,');
    expect(row).toContain(
      ',Ready meat,Store pickup,2026-11-28,Cash on delivery,',
    );
    expect(row?.endsWith(',970.00,126.52,250.00,720.00,120.00')).toBe(true);
  });

  it('quotes commas and quotes, keeps formulas as text, and writes the phone locally (QA P-9)', async () => {
    const csv = toOrdersCsv(
      await summaries({
        customerName: '=HYPERLINK("x"),1',
        customerPhone: '+966500000001',
      }),
    );

    expect(csv).toContain(`,"'=HYPERLINK(""x""),1",0500000001,`);
  });

  it('is only the header for no orders', () => {
    expect(toOrdersCsv([]).split('\r\n')).toHaveLength(2);
  });
});
