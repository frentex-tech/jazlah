import type { LedgerEntryResponseDto } from './dto/ledger-entry-response.dto';
import { toLedgerEntriesCsv } from './to-ledger-entries-csv';

describe('toLedgerEntriesCsv', () => {
  it('writes a row per entry in Arabic by default, SAR amounts, negatives as numbers, Riyadh times', () => {
    const entry: LedgerEntryResponseDto = {
      id: '1f2e3d4c-0000-4000-8000-000000000001',
      kind: 'sale',
      orderId: '7f3a2c1e-0b9d-4e5f-8a6b-1c2d3e4f5a6b',
      orderNumber: 'JZ-261211-0042',
      reference: null,
      salesHalalas: 64000,
      commissionHalalas: -7680,
      netHalalas: 56320,
      balanceAfterHalalas: 486000,
      settled: false,
      createdAt: new Date('2026-12-11T09:00:00.000Z'),
    };

    expect(toLedgerEntriesCsv([entry])).toBe(
      '\uFEFFالوقت,النوع,رقم الطلب,المرجع,المبيعات (ر.س),العمولة (ر.س),الصافي (ر.س),الرصيد بعدها (ر.س),مسوّاة\r\n' +
        '2026-12-11 12:00,بيع,JZ-261211-0042,,640.00,-76.80,563.20,4860.00,لا\r\n',
    );
    expect(toLedgerEntriesCsv([{ ...entry, settled: true }], 'en')).toBe(
      '\uFEFFTime,Kind,Order number,Reference,Sales (SAR),Commission (SAR),Net (SAR),Balance after (SAR),Settled\r\n' +
        '2026-12-11 12:00,Sale,JZ-261211-0042,,640.00,-76.80,563.20,4860.00,Yes\r\n',
    );
  });
});
