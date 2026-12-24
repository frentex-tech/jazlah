import { ApiProperty } from '@nestjs/swagger';

/** A season day's slaughter list as a CSV file, for the dashboard to save. */
export class AdhaExportResponseDto {
  @ApiProperty({
    example: 'jazlah-adha-2027-05-16.csv',
    description:
      'A file name to save it under: `jazlah-adha-<date>[-<first 8 characters of the vendor id>].csv`.',
  })
  fileName!: string;

  @ApiProperty({
    example:
      '\uFEFFرقم الطلب,المتجر,العميل,الجوال,المنتج,الحجم,الكمية,التقطيع,الطريقة,الفترة,العنوان,ملاحظات,حالة الدفع\r\n',
    description:
      'The CSV text: UTF-8 with a BOM, CRLF line ends, a header row, then one row per order line by slot start and order number (orders not cancelled; an unpaid order past its expiry left out).',
  })
  content!: string;
}
