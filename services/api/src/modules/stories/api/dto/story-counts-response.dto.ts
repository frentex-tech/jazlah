import { ApiProperty } from '@nestjs/swagger';

/** The stories review header: the tabs' counts and the stats row. */
export class StoryCountsResponseDto {
  @ApiProperty({
    type: 'integer',
    example: 4,
    description: 'Waiting for review.',
  })
  pending!: number;

  @ApiProperty({
    type: 'integer',
    example: 37,
    description: 'Approved and still showing.',
  })
  approved!: number;

  @ApiProperty({
    type: 'integer',
    example: 120,
    description: 'Approved and past their end (no longer showing).',
  })
  expired!: number;

  @ApiProperty({ type: 'integer', example: 2, description: 'Rejected.' })
  rejected!: number;

  @ApiProperty({
    type: 'integer',
    example: 1,
    description: 'Hidden after publishing.',
  })
  hidden!: number;

  @ApiProperty({
    type: 'integer',
    example: 12,
    description:
      'Published since the start of this Riyadh week (Sunday 00:00), still showing or not.',
  })
  publishedThisWeek!: number;

  @ApiProperty({
    type: 'integer',
    nullable: true,
    example: 42,
    description:
      'Average minutes from posting to approve or reject, over the last 30 days (Jazlah’s own and post-moderation stories left out); null when none was reviewed.',
  })
  avgReviewMinutes!: number | null;

  @ApiProperty({
    type: 'integer',
    example: 600,
    description:
      'Loyalty points given for published stories over the last 30 days.',
  })
  pointsAwarded!: number;
}
