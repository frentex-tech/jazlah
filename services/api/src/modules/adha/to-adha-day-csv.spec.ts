import { Money } from '@common/money/money';
import type { AdhaOrder } from '@modules/orders';
import { adhaExportFileNameOf } from './adha-export-file-name-of';
import { toAdhaDayCsv } from './to-adha-day-csv';

const SLOTS = new Map([
  ['slot-1', { startMinute: 420, endMinute: 660 }],
  ['slot-2', { startMinute: 780, endMinute: 1020 }],
]);

function order(changes: Partial<AdhaOrder>): AdhaOrder {
  return {
    number: 'JZ-270510-0001',
    status: 'confirmed',
    adhaSlotId: 'slot-1',
    window: { start: '07:00', end: '11:00' },
    vendor: { name: { ar: 'ملحمة الريان', en: 'Al Rayyan' } },
    customer: { name: 'عبدالله', phone: '+966500000001' },
    fulfilment: 'delivery',
    address: {
      label: 'البيت',
      location: { lat: 24.7, lng: 46.7 },
      city: 'الرياض',
      district: 'الملقا',
      street: 'طريق أنس بن مالك',
      building: '12',
      shortNationalAddress: null,
      driverInstructions: null,
    },
    notes: 'اتصل قبل',
    total: Money.of(167_500),
    refunded: Money.zero(),
    items: [
      {
        quantity: 1,
        notes: null,
        names: {
          name: { ar: 'نعيمي', en: 'Naeemi' },
          size: {
            id: 's1',
            approxWeightGrams: 18_000,
            tag: { ar: 'كبير', en: 'Large' },
          },
          cutting: { id: 'c1', name: { ar: 'أرباع', en: 'Quarters' } },
          exclusions: [],
          cook: null,
        },
      },
    ],
    ...changes,
  } as AdhaOrder;
}

/** The CSV's rows as cells, without the BOM (no cell here needs quotes). */
function cells(csv: string): string[][] {
  return csv
    .replace(/^\uFEFF/u, '')
    .trimEnd()
    .split('\r\n')
    .map((row) => row.split(','));
}

describe('toAdhaDayCsv', () => {
  it('writes the Arabic columns with the store, one row per line, every cell in order', () => {
    const [header, row] = cells(toAdhaDayCsv([order({})], SLOTS, 'ar', true));

    expect(header).toEqual([
      'رقم الطلب',
      'المتجر',
      'العميل',
      'الجوال',
      'المنتج',
      'الحجم',
      'الكمية',
      'التقطيع',
      'الطريقة',
      'الفترة',
      'العنوان',
      'ملاحظات',
      'حالة الدفع',
    ]);
    expect(row).toEqual([
      'JZ-270510-0001',
      'ملحمة الريان',
      'عبدالله',
      '0500000001',
      'نعيمي',
      'كبير',
      '1',
      'أرباع',
      'توصيل',
      '07:00–11:00',
      'طريق أنس بن مالك، 12، الملقا، الرياض',
      'اتصل قبل',
      'مدفوع',
    ]);
  });

  it('writes English without the store column for one vendor', () => {
    const [header, row] = cells(
      toAdhaDayCsv(
        [
          order({
            fulfilment: 'pickup',
            address: null,
            notes: null,
            items: [
              {
                ...order({}).items[0],
                quantity: 2,
                notes: 'بدون رأس',
                names: {
                  ...order({}).items[0].names,
                  size: { id: 's2', approxWeightGrams: 9000, tag: null },
                  cutting: null,
                },
              },
            ],
          }),
        ],
        SLOTS,
        'en',
        false,
      ),
    );

    expect(header).toEqual([
      'Order number',
      'Customer',
      'Phone',
      'Product',
      'Size',
      'Quantity',
      'Cutting',
      'Method',
      'Slot',
      'Address',
      'Notes',
      'Payment status',
    ]);
    expect(row).toEqual([
      'JZ-270510-0001',
      'عبدالله',
      '0500000001',
      'Naeemi',
      '9000 g',
      '2',
      'None',
      'Pickup',
      '07:00–11:00',
      'Store pickup',
      'بدون رأس',
      'Paid',
    ]);
  });

  it('joins the order notes then the line notes with « · »', () => {
    const [, row] = cells(
      toAdhaDayCsv(
        [order({ items: [{ ...order({}).items[0], notes: 'ملاحظة' }] })],
        SLOTS,
        'ar',
        false,
      ),
    );
    expect(row[10]).toBe('اتصل قبل · ملاحظة');
  });

  it('sorts by slot start, then order number', () => {
    const rows = cells(
      toAdhaDayCsv(
        [
          order({ number: 'JZ-3', adhaSlotId: 'slot-2' }),
          order({ number: 'JZ-2' }),
          order({ number: 'JZ-1' }),
        ],
        SLOTS,
        'en',
        false,
      ),
    ).slice(1);
    expect(rows.map((row) => [row[0], row[8]])).toEqual([
      ['JZ-1', '07:00–11:00'],
      ['JZ-2', '07:00–11:00'],
      ['JZ-3', '13:00–17:00'],
    ]);
  });

  it('labels the payment: awaiting, partly refunded, refunded', () => {
    const status = (changes: Partial<AdhaOrder>, lang: 'ar' | 'en') =>
      cells(toAdhaDayCsv([order(changes)], SLOTS, lang, false))[1][11];

    expect(status({ status: 'pending_payment' }, 'en')).toBe(
      'Awaiting payment',
    );
    expect(status({ refunded: Money.of(100_000) }, 'en')).toBe(
      'Partly refunded',
    );
    expect(status({ refunded: Money.of(167_500) }, 'en')).toBe('Refunded');
    expect(status({ status: 'pending_payment' }, 'ar')).toBe('بانتظار الدفع');
    expect(status({ refunded: Money.of(1) }, 'ar')).toBe('مسترد جزئيًا');
    expect(status({ refunded: Money.of(167_500) }, 'ar')).toBe('مسترد');
  });

  it('writes the phone locally, with no escape, and still escapes a formula elsewhere (QA P-9)', () => {
    const [, row] = cells(
      toAdhaDayCsv(
        [
          order({
            customer: { name: '=HYPERLINK(1)', phone: '+966586097032' },
          }),
        ],
        SLOTS,
        'en',
        false,
      ),
    );

    expect(row.slice(1, 3)).toEqual(["'=HYPERLINK(1)", '0586097032']);
  });

  it('writes the header alone for no order', () => {
    expect(cells(toAdhaDayCsv([], SLOTS, 'ar', true))).toHaveLength(1);
  });
});

describe('adhaExportFileNameOf', () => {
  it('names the day, and the first 8 characters of a vendor id', () => {
    expect(adhaExportFileNameOf('2027-05-16', undefined)).toBe(
      'jazlah-adha-2027-05-16.csv',
    );
    expect(
      adhaExportFileNameOf(
        '2027-05-16',
        '7e1f2a3b-4c5d-4e6f-8a9b-0c1d2e3f4a5b',
      ),
    ).toBe('jazlah-adha-2027-05-16-7e1f2a3b.csv');
  });
});
