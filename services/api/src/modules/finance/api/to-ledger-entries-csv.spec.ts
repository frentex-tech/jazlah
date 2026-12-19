import type { LedgerEntryResponseDto } from './dto/ledger-entry-response.dto';
import { toLedgerEntriesCsv } from './to-ledger-entries-csv';

describe('toLedgerEntriesCsv', () => {
  it('writes a row per entry, negative amounts as numbers, Riyadh times', () => {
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
      '\uFEFFcreatedAt,kind,orderNumber,reference,salesHalalas,commissionHalalas,netHalalas,balanceAfterHalalas,settled\r\n' +
        '2026-12-11 12:00,sale,JZ-261211-0042,,64000,-7680,56320,486000,false\r\n',
    );
  });
});
