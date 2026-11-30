import { ApiProperty } from '@nestjs/swagger';

/** An amount today and yesterday (Riyadh days), and its change. */
export class DashboardAmountKpiResponseDto {
  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 4835000,
    description:
      'Today so far, in halalas (VAT included). Null only for the average order value on a day without sales.',
  })
  todayHalalas!: number | null;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 4476852,
    description:
      'All of yesterday, in halalas. Null only for the average order value on a day without sales.',
  })
  yesterdayHalalas!: number | null;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 8,
    description:
      'Change from yesterday in percent, one decimal; null when yesterday is 0 or null.',
  })
  changePercent!: number | null;
}
