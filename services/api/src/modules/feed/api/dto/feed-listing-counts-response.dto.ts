import { ApiProperty } from '@nestjs/swagger';

/** The seller's listings per «إعلاناتي» tab (feed.md §4.3). */
export class FeedListingCountsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 3,
    description: '«منشورة»: live now.',
  })
  active!: number;

  @ApiProperty({
    type: 'integer',
    example: 1,
    description: '«متوقفة»: paused, not yet ended.',
  })
  paused!: number;

  @ApiProperty({
    type: 'integer',
    example: 0,
    description:
      '«منتهية»: ended, also those whose end passed before the job ran.',
  })
  expired!: number;

  @ApiProperty({
    type: 'integer',
    example: 0,
    description: '«محذوفة من الإدارة».',
  })
  removed!: number;
}
