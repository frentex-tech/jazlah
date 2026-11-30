import { ApiProperty } from '@nestjs/swagger';

/** A count today and yesterday (Riyadh days), and its change. */
export class DashboardCountKpiResponseDto {
  @ApiProperty({ type: 'integer', example: 128, description: 'Today so far.' })
  today!: number;

  @ApiProperty({
    type: 'integer',
    example: 114,
    description: 'All of yesterday.',
  })
  yesterday!: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 12.3,
    description:
      'Change from yesterday in percent, one decimal (negative: down); null when yesterday is 0.',
  })
  changePercent!: number | null;
}
