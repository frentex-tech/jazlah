import { ApiProperty } from '@nestjs/swagger';

/** The orders as a CSV file, for the dashboard to save. */
export class OrderExportResponseDto {
  @ApiProperty({
    example: 'jazlah-orders-2026-12-01-2026-12-31.csv',
    description: 'A file name to save it under.',
  })
  fileName!: string;

  @ApiProperty({
    example:
      'number,placedAt,status,totalHalalas\nJZ-261122,2026-12-01 10:12,delivered,25000\n',
    description:
      'The CSV text, UTF-8 with a header row; amounts in halalas, times in Riyadh.',
  })
  content!: string;
}
