import { ApiProperty } from '@nestjs/swagger';

/** The buy request counts, whatever the filters (contract §5.3). */
export class AdminFeedBuyRequestCountsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 1,
    description: 'Buy requests with an open or in-review report.',
  })
  reported!: number;

  @ApiProperty({ type: 'integer', example: 34, description: 'Open requests.' })
  open!: number;

  @ApiProperty({
    type: 'integer',
    example: 10,
    description: 'Closed requests.',
  })
  closed!: number;

  @ApiProperty({
    type: 'integer',
    example: 6,
    description: 'Expired requests.',
  })
  expired!: number;

  @ApiProperty({
    type: 'integer',
    example: 2,
    description: 'Removed requests.',
  })
  removed!: number;
}
