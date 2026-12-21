import type { PayoutResponseDto } from './dto/payout-response.dto';
import { toPayoutsCsv } from './to-payouts-csv';

const PAYOUT: PayoutResponseDto = {
  id: '9a8b7c6d-0000-4000-8000-000000000004',
  number: 'P-0318',
  vendorId: '6b7c8d9e-0000-4000-8000-00000000000a',
  vendorName: { ar: 'ملحمة الريان', en: 'Al Rayan' },
  ibanLast4: '7519',
  amountHalalas: 486000,
  status: 'paid',
  periodStart: '2026-12-06',
  periodEnd: '2026-12-12',
  scheduledFor: '2026-12-13',
  transferRef: 'TRX-1',
  // 00:30 on 2026-12-14 in Riyadh, still the 13th in UTC.
  paidAt: new Date('2026-12-13T21:30:00.000Z'),
  paidBy: { id: '0b5c7d2e-0000-4000-8000-000000000003', name: 'سارة' },
  createdAt: new Date('2026-12-13T00:05:00.000Z'),
};

describe('toPayoutsCsv', () => {
  it('writes a row per payout, the Arabic store name and a Riyadh paid time', () => {
    const [header, row, end] = toPayoutsCsv([PAYOUT]).split('\r\n');

    expect(header).toBe(
      '\uFEFFرقم التحويل,المتجر,معرّف المتجر,بداية الفترة,نهاية الفترة,موعد التحويل,المبلغ (ر.س),الحالة,آخر 4 من الآيبان,مرجع التحويل,وقت التحويل,حوّله',
    );
    expect(row).toBe(
      'P-0318,ملحمة الريان,6b7c8d9e-0000-4000-8000-00000000000a,2026-12-06,2026-12-12,2026-12-13,4860.00,تم التحويل,7519,TRX-1,2026-12-14 00:30,سارة',
    );
    expect(end).toBe('');
  });

  it('writes English headers, the English store name and status with `en`', () => {
    const [header, row] = toPayoutsCsv([PAYOUT], 'en').split('\r\n');

    expect(header?.startsWith('\uFEFFPayout number,Store,Store ID,')).toBe(
      true,
    );
    expect(row).toContain(',Al Rayan,');
    expect(row).toContain(',4860.00,Paid,');
  });

  it('leaves the cells of a payout not paid yet empty', () => {
    const row = toPayoutsCsv([
      {
        ...PAYOUT,
        status: 'scheduled',
        ibanLast4: null,
        transferRef: null,
        paidAt: null,
        paidBy: null,
      },
    ]).split('\r\n')[1];

    expect(row?.endsWith(',4860.00,بانتظار الاعتماد,,,,')).toBe(true);
  });
});
