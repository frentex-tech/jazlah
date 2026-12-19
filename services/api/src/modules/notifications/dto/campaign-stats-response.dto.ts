import { ApiProperty } from '@nestjs/swagger';

/** A campaign's reach so far, per customer. */
export class CampaignStatsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 1240,
    description: 'Customers in the audience when sending started; 0 before.',
  })
  targeted!: number;

  @ApiProperty({
    type: 'integer',
    example: 1180,
    description: 'Customers whose push reached at least one device.',
  })
  sent!: number;

  @ApiProperty({
    type: 'integer',
    example: 12,
    description: 'Customers whose push failed on every device.',
  })
  failed!: number;

  @ApiProperty({
    type: 'integer',
    example: 430,
    description: 'Customers who opened it in the inbox.',
  })
  readCount!: number;
}
