import { ApiProperty } from '@nestjs/swagger';

/** The listing tab counts, whatever the filters (contract §5.3). */
export class AdminFeedListingCountsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 14,
    description:
      'Listings with an open or in-review report («بانتظار المراجعة»).',
  })
  reported!: number;

  @ApiProperty({
    type: 'integer',
    example: 120,
    description: 'Active, paused or expired listings («منشورة»).',
  })
  published!: number;

  @ApiProperty({
    type: 'integer',
    example: 9,
    description: 'Removed listings or a banned seller’s («مرفوضة ومحظورة»).',
  })
  removedOrBanned!: number;

  @ApiProperty({
    type: 'integer',
    example: 101,
    description: 'Active listings.',
  })
  active!: number;

  @ApiProperty({ type: 'integer', example: 7, description: 'Paused listings.' })
  paused!: number;

  @ApiProperty({
    type: 'integer',
    example: 12,
    description: 'Expired listings.',
  })
  expired!: number;

  @ApiProperty({
    type: 'integer',
    example: 6,
    description: 'Removed listings.',
  })
  removed!: number;
}
