import { ApiProperty } from '@nestjs/swagger';

/** Orders placed on one Riyadh day. */
export class DashboardDayOrdersResponseDto {
  @ApiProperty({
    format: 'date',
    example: '2026-11-30',
    description: 'The Riyadh day, `yyyy-MM-dd`.',
  })
  date!: string;

  @ApiProperty({
    type: 'integer',
    example: 112,
    description:
      'Orders placed that day that count as sales, not cancelled or returned (0 when none).',
  })
  orders!: number;
}
