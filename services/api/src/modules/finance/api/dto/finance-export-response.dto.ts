import { ApiProperty } from '@nestjs/swagger';

/** A finance CSV export, for the dashboard to save. */
export class FinanceExportResponseDto {
  @ApiProperty({
    example: 'jazlah-earnings-2026-12-01-2026-12-31.csv',
    description: 'A file name to save it under.',
  })
  fileName!: string;

  @ApiProperty({
    example:
      'createdAt,kind,orderNumber,netHalalas\r\n2026-12-11 12:00,sale,JZ-261211-0042,56320\r\n',
    description:
      "The CSV text: UTF-8 with a BOM (Excel shows Arabic), a header row, CRLF line ends; amounts in halalas, times in Riyadh; a cell starting with `=`, `+`, `-` or `@` is prefixed with `'`.",
  })
  content!: string;
}
